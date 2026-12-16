// Vercel Functions。Adaption に「許可したIDを1つ選ぶ」ことだけを頼む。
// 送るのは列挙値だけで、入力値・正解・セーブ・認証トークンは渡さない。
// 依存を増やさないよう、IDの一覧は web/hints.ts・web/adapt.ts と同じものをここにも持つ（テストで一致を確認）。
import { createClient } from "@supabase/supabase-js";

export const hintIds: Record<string, readonly string[]> = {
  letter: ["season", "seat", "order"],
  clock: ["start", "bells", "steps"],
  ticket: ["reverse", "symbols", "seat"],
  lock: ["reading", "duration", "rollover"],
};
export const mistakeIds: Record<string, readonly string[]> = {
  letter: ["none", "swapped", "season", "seat", "other"],
  clock: ["none", "bells", "steps", "other"],
  ticket: ["none", "forward", "seat", "other"],
  lock: ["none", "departure", "carry", "other"],
};
export const tierIds = ["guide", "steady", "challenge"] as const;
export const voiceIds = [
  "swift",
  "careful",
  "persist",
  "helped",
  "story",
] as const;
const speed = ["fast", "medium", "slow"],
  hints = ["none", "some", "many"],
  misses = ["few", "some", "many"],
  prefs = ["unset", "story", "puzzle", "relax"],
  attempts = ["zero", "one", "many"];

type Plan = { instructions: string; allowed: readonly string[] };
const has = (x: Record<string, unknown>, keys: string[]) =>
  Object.keys(x).sort().join() === [...keys].sort().join();
const one = (list: readonly unknown[], v: unknown) => list.includes(v);

/** 要求を検査し、モデルへの指示と許可IDを返す。不正なら null */
export function plan(x: any): Plan | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  if (x.kind === "hint") {
    if (
      !has(x, ["kind", "puzzle", "level", "mistake", "attempts", "previous"]) ||
      !Object.hasOwn(hintIds, x.puzzle) ||
      !one([1, 2], x.level) ||
      !one(mistakeIds[x.puzzle], x.mistake) ||
      !one(attempts, x.attempts) ||
      !one(["none", ...hintIds[x.puzzle]], x.previous)
    )
      return null;
    return {
      allowed: hintIds[x.puzzle],
      instructions:
        "You coach a player in a Japanese train escape puzzle. Choose the single best hint focus ID for their latest mistake. " +
        {
          letter:
            "Puzzle: two-digit box number. season: tens digit comes from the stamp season. seat: ones digit is the addressee seat. order: digits were swapped.",
          clock:
            "Puzzle: advance a stopped watch. start: count from the stopped minute. bells: each bell adds 5 minutes. steps: each footstep adds 1 minute.",
          ticket:
            "Puzzle: press three stamps then a seat. reverse: press in reverse order. symbols: use the same three stamps. seat: final number is the owner's seat.",
          lock: "Puzzle: arrival time lock. reading: departure vs arrival confusion. duration: add travel time. rollover: minute or midnight rollover.",
        }[x.puzzle as string] +
        " At level 2 you may keep the previous focus to go deeper. Return one allowed ID only.",
    };
  }
  if (x.kind === "pace") {
    if (
      !has(x, ["kind", "speed", "hints", "misses", "pref", "tier"]) ||
      !one(speed, x.speed) ||
      !one(hints, x.hints) ||
      !one(misses, x.misses) ||
      !one(prefs, x.pref) ||
      !one(tierIds, x.tier)
    )
      return null;
    const i = tierIds.indexOf(x.tier);
    return {
      allowed: tierIds.filter((_, j) => Math.abs(i - j) <= 1),
      instructions:
        "Pick the difficulty for the next chapter of a gentle story puzzle game so the player stays engaged without frustration. guide: more scaffolding. steady: standard. challenge: fewer clues. Inputs are coarse buckets of the player's recent speed, hint use and mistakes, plus their stated preference (story, puzzle, relax or unset). Change at most one step from the current tier. Return one allowed ID only.",
    };
  }
  if (x.kind === "voice") {
    if (
      !has(x, ["kind", "speed", "hints", "misses", "pref"]) ||
      !one(speed, x.speed) ||
      !one(hints, x.hints) ||
      !one(misses, x.misses) ||
      !one(prefs, x.pref)
    )
      return null;
    return {
      allowed: voiceIds,
      instructions:
        "Pick the encouraging remark a kind bird conductor makes after the player finishes a chapter. swift: praise quick and clean solving. careful: praise steady, careful solving. persist: praise retrying after many mistakes. helped: reassure that using hints is fine. story: thank them for engaging with the story. Return one allowed ID only.",
    };
  }
  return null;
}

export type Take = "ok" | "limited" | "denied";
export async function respond(
  request: Request,
  take: (jwt: string) => Promise<Take>,
  call: typeof fetch,
) {
  const reply = (status: number, id?: string) =>
    Response.json(id ? { source: "adaption", id } : { source: "fixed" }, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415);
  const jwt = request.headers
    .get("authorization")
    ?.match(/^Bearer ([\w.-]{10,4096})$/)?.[1];
  if (!jwt) return reply(401);
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400);
    let raw = "",
      size = 0;
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 1024) {
        await reader.cancel();
        return reply(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    let x;
    try {
      x = JSON.parse(raw + decoder.decode());
    } catch {
      return reply(400);
    }
    const p = plan(x);
    if (!p) return reply(400);
    const { ADAPTION_API_KEY: key, ADAPTION_MODEL: model } = process.env;
    if (!key || !model) return reply(503);
    const t = await take(jwt);
    if (t === "denied") return reply(401);
    if (t !== "ok") return reply(429);
    const { kind: _, ...facts } = x;
    const res = await call(
      "https://api.prod.adaptionlabs.ai/api/v1/responses",
      {
        method: "POST",
        signal: AbortSignal.timeout(4000),
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          store: false,
          temperature: 0.2,
          max_output_tokens: 64,
          instructions: p.instructions,
          input: JSON.stringify({ ...facts, allowed: p.allowed }),
        }),
      },
    );
    if (!res.ok) return reply(503);
    const data = await res.json();
    if (data?.status !== "completed") return reply(503);
    const id = (
      typeof data.output_text === "string"
        ? data.output_text
        : data.output
            ?.flatMap((i: any) => i?.content ?? [])
            .filter((c: any) => c?.type === "output_text")
            .map((c: any) => c.text)
            .join("")
    )?.trim();
    return p.allowed.includes(id) ? reply(200, id) : reply(503);
  } catch {
    return reply(503);
  }
}

export default {
  fetch(request: Request) {
    return respond(
      request,
      async (token) => {
        const url = process.env.VITE_SUPABASE_URL,
          anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        if (!url || !anon) return "limited";
        const db = createClient(url, anon, { accessToken: async () => token });
        const { data, error, status } = await db.rpc("train_take");
        if (status === 401 || status === 403) return "denied";
        return !error && data === true ? "ok" : "limited";
      },
      fetch,
    );
  },
};
