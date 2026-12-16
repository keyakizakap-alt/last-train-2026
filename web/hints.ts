// 誤答の種類に合わせて、ヒントの焦点を選ぶ。表示する文章はすべて端末側の固定文。
import { time, type Mission } from "./game";
import type { Kind } from "./adapt";

export const hintIds = {
  letter: ["season", "seat", "order"],
  clock: ["start", "bells", "steps"],
  ticket: ["reverse", "symbols", "seat"],
  lock: ["reading", "duration", "rollover"],
} as const satisfies Record<Kind, readonly string[]>;
export const mistakeIds = {
  letter: ["none", "swapped", "season", "seat", "other"],
  clock: ["none", "bells", "steps", "other"],
  ticket: ["none", "forward", "seat", "other"],
  lock: ["none", "departure", "carry", "other"],
} as const satisfies Record<Kind, readonly string[]>;
export type HintId<K extends Kind = Kind> = (typeof hintIds)[K][number];
export type Mistake<K extends Kind = Kind> = (typeof mistakeIds)[K][number];

export const kindOf = (r: number): Kind =>
  (["letter", "clock", "ticket"] as const)[r];

/** 誤答を分類する。値は端末の外へ出さない */
export function classify(kind: Kind, m: Mission, value: string): Mistake {
  const v = value.normalize("NFKC").trim();
  if (kind === "letter") {
    const s = String(m.b + 1),
      w = String(m.c + 1);
    if (v === w + s && w !== s) return "swapped";
    if (v[0] === s) return "seat";
    if (v[1] === w) return "season";
    return "other";
  }
  if (kind === "clock") {
    const n = Number(v);
    if (n === m.from + m.c + 1) return "bells";
    if (n === m.from + (m.b + 1) * 5) return "steps";
    return "other";
  }
  if (kind === "ticket") {
    const marks = v.slice(0, 3),
      seat = v.slice(3);
    if (marks === m.order.join("")) return "forward";
    if (marks === [...m.order].reverse().join("") && seat !== String(m.c + 1))
      return "seat";
    return "other";
  }
  if (v === time(m.depart).replace(":", "").padStart(4, "0"))
    return "departure";
  if (+v.slice(2) >= 60 || +v.slice(0, 2) >= 24) return "carry";
  return "other";
}

/** 端末内のルール。誤答の種類からヒントの焦点を選ぶ */
const order: Record<Kind, Record<string, readonly string[]>> = {
  letter: {
    swapped: ["order", "season", "seat"],
    season: ["season", "seat", "order"],
    seat: ["seat", "season", "order"],
    none: ["season", "seat", "order"],
    other: ["season", "seat", "order"],
  },
  clock: {
    bells: ["bells", "steps", "start"],
    steps: ["steps", "bells", "start"],
    none: ["start", "bells", "steps"],
    other: ["start", "bells", "steps"],
  },
  ticket: {
    forward: ["reverse", "symbols", "seat"],
    seat: ["seat", "reverse", "symbols"],
    none: ["reverse", "symbols", "seat"],
    other: ["reverse", "symbols", "seat"],
  },
  lock: {
    departure: ["reading", "duration", "rollover"],
    carry: ["rollover", "duration", "reading"],
    none: ["duration", "rollover", "reading"],
    other: ["duration", "rollover", "reading"],
  },
};
export function localHint(
  kind: Kind,
  mistake: string,
  level: 1 | 2,
  previous: string,
): HintId {
  const list = order[kind][mistake] ?? order[kind].none;
  // 2段階目は同じ焦点を深めてよい。1段階目は前回と違う焦点を優先する
  return (
    level === 2 ? list[0] : (list.find((i) => i !== previous) ?? list[0])
  ) as HintId;
}

/** ヒントIDごとの文章。[1段階目, 2段階目] */
export function hintLines(kind: Kind, id: string, m: Mission): [string, string] {
  const bells = (m.b + 1) * 5;
  const lines: Record<Kind, Record<string, [string, string]>> = {
    letter: {
      season: [
        "十の位は、切手の季節で決まるよ。",
        m.seal + "の切手は " + (m.b + 1) + " 番目。十の位は " + (m.b + 1) + "。",
      ],
      seat: [
        "一の位は、宛名の人の席番号。",
        m.who + "の席は " + (m.c + 1) + " 番。一の位は " + (m.c + 1) + "。",
      ],
      order: [
        "十の位が切手、一の位が宛名。並べる順番に気をつけて。",
        "切手の数字を先に、宛名の数字をあとに書こう。",
      ],
    },
    clock: {
      start: [
        "止まった針の位置から数えはじめよう。",
        "はじめは " + m.from + " 分。そこに鐘と足音のぶんを足すよ。",
      ],
      bells: [
        "鐘ひとつで5分進むよ。",
        "鐘が " + (m.b + 1) + " 回で " + bells + " 分進む。",
      ],
      steps: [
        "足音ひとつで1分進むよ。",
        m.who + "の足音 " + (m.c + 1) + " 歩で " + (m.c + 1) + " 分進む。",
      ],
    },
    ticket: {
      reverse: [
        "帰りは、行きと反対の順番で押そう。",
        "最初に押すのは「" + m.order[2] + "」。",
      ],
      symbols: [
        "押す印は、行きと同じ三つだよ。",
        "行きは " + m.order.join(" → ") + "。これを右から押す。",
      ],
      seat: [
        "最後の数字は、切符の持ち主の席番号。",
        m.who + "の席は " + (m.c + 1) + " 番。",
      ],
    },
    lock: {
      reading: [
        "「発」はどんな意味かな？",
        "扉に入れるのは、列車が着くほうの時刻だよ。",
      ],
      duration: [
        "乗っている時間は何分かな？",
        "発車時刻に所要時間を足してみよう。",
      ],
      rollover: [
        "長い針が一周すると、短い針はどう動くかな？",
        "60分で次の時間。24時は00時。",
      ],
    },
  };
  return lines[kind][id] ?? lines[kind][hintIds[kind][0]];
}

/** 3段階目は答えを示す */
export function answerLine(kind: Kind, m: Mission) {
  return {
    letter: "私書箱は " + m.key,
    clock: m.target + " 分に合わせよう。",
    ticket:
      [...m.order].reverse().join(" → ") + "、席は " + (m.c + 1),
    lock: "到着は " + m.code,
  }[kind];
}

export const attemptsBucket = (n: number) =>
  n === 0 ? "zero" : n === 1 ? "one" : "many";
