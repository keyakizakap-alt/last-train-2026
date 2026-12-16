// 端末内の適応エンジン。生の記録は端末から出さず、外へ送るのは区分だけ。
import type { Tier } from "./story";

export type Pref = "unset" | "story" | "puzzle" | "relax";
export const prefs: readonly Pref[] = ["unset", "story", "puzzle", "relax"];
export const prefNames: Record<Pref, string> = {
  unset: "おまかせ",
  story: "物語をじっくり",
  puzzle: "謎解きの手応え",
  relax: "気楽に進む",
};
export const tierIds = ["guide", "steady", "challenge"] as const;
export type TierId = (typeof tierIds)[number];
export const voiceIds = [
  "swift",
  "careful",
  "persist",
  "helped",
  "story",
] as const;
export type VoiceId = (typeof voiceIds)[number];
export const voices: Record<VoiceId, string> = {
  swift: "「迷いのない検札だった。見ていて気持ちがいいよ」",
  careful: "「ひとつずつ確かめる歩き方、ぼくは好きだな」",
  persist: "「何度間違えても、扉の前に戻ってきた。それがいちばん大事なんだ」",
  helped:
    "「ヒントを聞くのは恥ずかしいことじゃない。車掌は、そのためにいるんだから」",
  story: "「忘れ物の話を、ちゃんと聞いてくれてありがとう」",
};

export type Kind = "letter" | "clock" | "ticket" | "lock";
export type Solve = { kind: Kind; ms: number; misses: number; hints: number };
export type Profile = {
  v: 1;
  pref: Pref;
  /** -1 は自動。0〜2 は手動で固定した難しさ */
  mode: -1 | 0 | 1 | 2;
  /** いま適用している難しさ */
  tier: Tier;
  /** 解いた謎の数 */
  runs: number;
  /** 0〜1 の手応え。高いほど楽に解けている */
  skill: number;
  /** 1問あたりの秒数・ヒント数・誤答数の指数移動平均 */
  pace: number;
  hint: number;
  miss: number;
};

export function freshProfile(): Profile {
  return {
    v: 1,
    pref: "unset",
    mode: -1,
    tier: 1,
    runs: 0,
    skill: 0.6,
    pace: 60,
    hint: 0,
    miss: 0,
  };
}

const num = (x: unknown, lo: number, hi: number) =>
  typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
export function validateProfile(v: unknown): Profile {
  const p = v as Profile;
  if (
    !p ||
    typeof p !== "object" ||
    p.v !== 1 ||
    !prefs.includes(p.pref) ||
    ![-1, 0, 1, 2].includes(p.mode) ||
    ![0, 1, 2].includes(p.tier) ||
    !Number.isInteger(p.runs) ||
    !num(p.runs, 0, 1e6) ||
    !num(p.skill, 0, 1) ||
    !num(p.pace, 0, 3600) ||
    !num(p.hint, 0, 3) ||
    !num(p.miss, 0, 50)
  )
    throw Error("invalid profile");
  const { pref, mode, tier, runs, skill, pace, hint, miss } = p;
  return { v: 1, pref, mode, tier, runs, skill, pace, hint, miss };
}

export const PROFILE_KEY = "train26.profile.v1";
export function loadProfile(): Profile {
  try {
    return validateProfile(
      JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"),
    );
  } catch {
    return freshProfile();
  }
}

const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
const round = (x: number, d = 1000) => Math.round(x * d) / d;

/** 1問の解き方を 0〜1 の手応えに変える */
export function score(r: Solve) {
  const s = r.ms / 1000;
  return clamp(
    1 -
      0.22 * Math.min(r.hints, 3) -
      0.08 * Math.min(r.misses, 5) -
      (s > 240 ? 0.2 : s > 120 ? 0.12 : s > 60 ? 0.05 : 0),
    0,
    1,
  );
}

export function record(p: Profile, r: Solve): Profile {
  const a = p.runs < 3 ? 0.5 : 0.3,
    s = clamp(r.ms / 1000, 0, 600);
  return {
    ...p,
    runs: p.runs + 1,
    skill: round(clamp(p.skill * (1 - a) + score(r) * a, 0, 1)),
    pace: round(p.pace * (1 - a) + s * a, 10),
    hint: round(clamp(p.hint * (1 - a) + Math.min(r.hints, 3) * a, 0, 3)),
    miss: round(clamp(p.miss * (1 - a) + Math.min(r.misses, 50) * a, 0, 50)),
  };
}

export type Buckets = {
  speed: "fast" | "medium" | "slow";
  hints: "none" | "some" | "many";
  misses: "few" | "some" | "many";
  pref: Pref;
};
/** 外部に渡せるのはこの区分だけ */
export function buckets(p: {
  pace: number;
  hint: number;
  miss: number;
  pref: Pref;
}): Buckets {
  return {
    speed: p.pace < 45 ? "fast" : p.pace < 120 ? "medium" : "slow",
    hints: p.hint < 0.3 ? "none" : p.hint < 1.2 ? "some" : "many",
    misses: p.miss < 0.5 ? "few" : p.miss < 2 ? "some" : "many",
    pref: p.pref,
  };
}
export const bucketNames = {
  speed: { fast: "速い", medium: "ふつう", slow: "じっくり" },
  hints: { none: "ほぼ使わない", some: "ときどき", many: "よく使う" },
  misses: { few: "少なめ", some: "ふつう", many: "多め" },
};

/** 次の便の難しさの候補。前回から1段階以内 */
export function nearby(tier: Tier): Tier[] {
  return ([0, 1, 2] as Tier[]).filter((t) => Math.abs(t - tier) <= 1);
}

/** 端末内のルールで次の便の難しさを決める */
export function suggest(p: Profile): Tier {
  if (p.mode >= 0) return p.mode as Tier;
  if (p.runs === 0) return p.pref === "puzzle" ? 1 : p.pref === "unset" ? 1 : 0;
  const v =
    p.skill + (p.pref === "puzzle" ? 0.08 : p.pref === "relax" ? -0.12 : 0);
  let t: Tier = v < 0.5 ? 0 : v < 0.8 ? 1 : 2;
  if (p.pref === "relax" && t > 1) t = 1;
  return clamp(t, p.tier - 1, p.tier + 1) as Tier;
}

export type Source = "manual" | "first" | "local" | "ai";
export function reason(from: Tier, to: Tier, source: Source) {
  if (source === "manual") return "乗車帳で選んだ難しさです。";
  if (source === "first") return "旅のしかたに合わせて選びました。";
  if (to > from)
    return "ヒントをあまり使わずに解けています。次の便は手がかりを少し減らします。";
  if (to < from)
    return "時間やヒントを使って、ていねいに解いています。次の便は手がかりを増やします。";
  return [
    "手がかりの多い便を続けます。",
    "いまの調子に合う便を続けます。",
    "手強い便を続けます。",
  ][to];
}

/** 章の締めくくりに車掌がかける言葉を、端末内のルールで選ぶ */
export function voiceFor(run: Buckets): VoiceId {
  if (run.hints === "none" && run.misses === "few")
    return run.speed === "slow" ? "careful" : "swift";
  if (run.hints === "many") return "helped";
  if (run.misses === "many") return "persist";
  if (run.pref === "story") return "story";
  return run.hints === "some" ? "helped" : "careful";
}

/** 章の集計を区分にする */
export function runBuckets(
  r: { ms: number; misses: number; hints: number; n: number },
  pref: Pref,
) {
  const n = Math.max(1, r.n);
  return buckets({
    pace: r.ms / 1000 / n,
    hint: r.hints / n,
    miss: r.misses / n,
    pref,
  });
}
