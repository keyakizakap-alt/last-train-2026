import { createClient } from "@supabase/supabase-js";
const ids = ["reading", "duration", "rollover"];
export function valid(x: any) {
  return (
    !!x &&
    Object.keys(x).sort().join() === "attempts,level,mistake,previous" &&
    [1, 2].includes(x.level) &&
    ["none", "departure", "carry", "other"].includes(x.mistake) &&
    ["zero", "one", "many"].includes(x.attempts) &&
    ["none", ...ids].includes(x.previous)
  );
}
export async function respond(
  request: Request,
  take: (jwt: string) => Promise<boolean>,
  call: typeof fetch,
) {
  const reply = (status: number, hintId?: string) =>
    Response.json(
      hintId ? { source: "adaption", hintId } : { source: "fixed" },
      { status, headers: { "Cache-Control": "no-store" } },
    );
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
    if (!valid(x)) return reply(400);
    const { ADAPTION_API_KEY: key, ADAPTION_MODEL: model } = process.env;
    if (!key || !model) return reply(503);
    if (!(await take(jwt))) return reply(429);
    const allowed = ids.filter((i) => i !== x.previous);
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
          max_output_tokens: 64,
          instructions:
            "Select one hint ID for a train arrival puzzle. reading: interpret timetable. duration: add travel time. rollover: handle minute or midnight rollover. Return one allowed ID only.",
          input: JSON.stringify({ ...x, allowed }),
        }),
      },
    );
    if (!res.ok) return reply(503);
    const data = await res.json();
    if (data.status !== "completed") return reply(503);
    const id = (
      data.output_text ??
      data.output
        ?.flatMap((i: any) => i.content ?? [])
        .filter((c: any) => c.type === "output_text")
        .map((c: any) => c.text)
        .join("")
    )?.trim();
    return allowed.includes(id) ? reply(200, id) : reply(503);
  } catch {
    return reply(503);
  }
}
export default {
  fetch(request: Request) {
    return respond(
      request,
      async (token) => {
        const db = createClient(
          process.env.VITE_SUPABASE_URL!,
          process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
          { accessToken: async () => token },
        );
        const { data, error } = await db.rpc("train_take");
        return !error && data === true;
      },
      fetch,
    );
  },
};
