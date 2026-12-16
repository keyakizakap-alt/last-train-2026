// 物語モード：12月32日線の7駅。章ごとに難しさ別の3便を持つ。
export type Tier = 0 | 1 | 2;
export const tierNames = ["やさしい", "ふつう", "手強い"] as const;
export const tierGreetings = [
  "「今夜は手がかりを多めに置いておいたよ。ゆっくりでいい」",
  "「いつもどおりの便だよ。きみなら大丈夫」",
  "「今夜は手がかりを少なめにしておいた。腕の見せどころだね」",
];

export type Chapter = {
  station: string;
  title: string;
  /** やさしい・ふつう・手強いの便番号。終章は特別便2026号のみ */
  flights: readonly [number, number, number];
  intro: readonly string[];
  talk: string;
  aside: string;
  /** 忘れ物を拾ったときの記憶。終章は区間ごと */
  found: readonly string[];
  /** 伝言を解いたあとの真相。終章は区間ごと */
  reveal: readonly string[];
  epilogue: string;
  choices: readonly [string, string];
  results: readonly [string, string];
  fragment: readonly [string, string];
};

export const chapters: readonly Chapter[] = [
  {
    station: "封筒坂",
    title: "届かなかった手紙",
    flights: [19, 1, 166],
    intro: [
      "大晦日、23時58分。最終列車で、うたた寝をしてしまった。",
      "目を開けると、電光掲示板に「次は、12月32日」。乗客は、私ひとり。",
      "向かいの席で、帽子をかぶった小鳥が切符を数えている。",
    ],
    talk: "「ようこそ、12月32日線へ。今年に置いてきたものを拾うまで、この列車は元日に着きません」",
    aside:
      "「ぼくは車掌。座席で忘れ物を見つけたら、伝言のところへ持っておいで」",
    found: [
      "凪へ。転校の朝、凪は私の分まで席を取って待っていた。私は、行かなかった。",
    ],
    reveal: ["「ごめん。会いたかった。」差出人は、一年前の私だった。"],
    epilogue:
      "封筒坂のホームに、ひと吹きだけ懐かしい風が通った。凪の住所は、まだ覚えている。",
    choices: ["手紙をポケットにしまう", "手紙を座席に置いていく"],
    results: [
      "元日になったら、切手を買いに行こう。",
      "書いた言葉は、もう私に届いた。それでいい。",
    ],
    fragment: [
      "凪の席",
      "取っておいてくれた席に、今度は私から座りに行く。",
    ],
  },
  {
    station: "時計台前",
    title: "止まった懐中時計",
    flights: [1139, 1190, 1289],
    intro: [
      "列車は速度を落とし、雪の積もった時計台の前を通り過ぎた。",
      "座席に、古い懐中時計。裏蓋に「律」と彫ってある。父の名前だ。",
    ],
    talk: "「その時計は、去年の12月32日の忘れ物。持ち主は、もう降りたよ」",
    aside:
      "「去年の終電にもね、ひとり乗っていたんだ。きみによく似た歩き方の人が」",
    found: [
      "去年の大晦日、「迎えはいらない」と言って家を出た。父はそれでも、駅で待っていたらしい。",
    ],
    reveal: ["針が動きだした。窓に一瞬、改札で手を振る父の姿が映った。"],
    epilogue:
      "去年この席に座っていたのは、父だった。父も、言えなかったことを拾って降りたのだろうか。",
    choices: ["時計を巻いて持ち帰る", "止まった時刻のまま預ける"],
    results: [
      "カチ、と秒針が進む。今年の待ち合わせには、私から行こう。",
      "止まった針は、あの夜の父の待ち時間。そのまま車掌に預けておく。",
    ],
    fragment: [
      "父の秒針",
      "父は毎年この時計を一分だけ進めていた。私が乗り遅れないように。",
    ],
  },
  {
    station: "改札口",
    title: "小鳥の切符",
    flights: [1815, 1908, 2007],
    intro: [
      "車掌が帽子を落とした。拾い上げると、裏に小さな縫い取りがある。",
      "座席には切符が一枚。行き先は「元日」。人数の欄には、二人。",
    ],
    talk: "「それはぼくの切符。……今夜は、検札を手伝ってくれる？」",
    aside: "「ぼくの切符は、まだ一度も改札を通ったことがないんだ」",
    found: [
      "葵は毎朝、改札の端に米粒を三つ置いていた。小鳥はお礼を言えないまま、冬が来た。",
    ],
    reveal: ["切符は二人分。車掌もずっと、家に帰れずにいた。"],
    epilogue:
      "「ぼくはこの列車を降りられない。誰かが代わりに乗るまでは」小鳥は笑って、帽子を深くかぶり直した。",
    choices: ["一緒に降りようと言う", "黙って隣に座る"],
    results: [
      "小鳥は目を丸くして、それから小さくうなずいた。",
      "肩に、ふわりと羽の重み。小鳥は何も言わなかった。",
    ],
    fragment: ["三粒の米", "葵が置いた米粒の数だけ、小鳥は朝を数えていた。"],
  },
  {
    station: "紡ぎ町",
    title: "宛先のある返事",
    flights: [979, 1012, 1090],
    intro: [
      "車内灯が一度消えて、また点いた。網棚に、見覚えのある赤いマフラー。",
      "その下に、もう一通の封筒。駅の私書箱の鍵が、紐で結ばれている。",
    ],
    talk: "「この列車の忘れ物はね、持ち主のところにしか落ちてこないんだ」",
    aside:
      "「私書箱には、出しそびれた手紙が溜まっていく。開けるのは、いつも少し勇気がいる」",
    found: ["紬へ。借りたままのマフラーのお礼を、一行も書けずにいた手紙。"],
    reveal: [
      "私書箱の奥に、私宛ての封筒が何通も。紬の字で「返さなくていい。会いに来る口実にして」",
    ],
    epilogue: "置いてきたつもりのものは、誰かがちゃんと預かってくれていた。",
    choices: ["マフラーを巻いて降りる", "マフラーを私書箱に返す"],
    results: [
      "首元があたたかい。口実なら、もう手の中にある。",
      "返事と一緒に、私書箱へ。紬なら、きっと笑って受け取る。",
    ],
    fragment: [
      "赤い毛糸",
      "父の時計の紐も、車掌の帽子も、同じ赤い毛糸で編まれていた。",
    ],
  },
  {
    station: "雪傘橋",
    title: "間に合わなかった一分",
    flights: [1409, 1463, 1559],
    intro: [
      "鉄橋の上で、列車がゆっくりと止まった。雪が窓を叩いている。",
      "座席に、二つ目の懐中時計。刻印は「蓮」。父の時計と同じ型だ。",
    ],
    talk: "「12月32日はね、誰かが間に合わなかった一分を集めてできているんだ」",
    aside:
      "「さよならを言いそびれた一分、謝りそびれた一分。ぼくはそれを拾って、時刻表に綴じてきた」",
    found: [
      "蓮の引っ越しの日、さよならの代わりに傘を貸した。蓮の列車は、一分早く出た。",
    ],
    reveal: [
      "針が合うと、窓の外の雪が止まった。この列車の時刻表は、乗客たちの「間に合わなかった一分」でできている。",
    ],
    epilogue:
      "車掌は毎年その一分を拾い集めて、どこにもない一日を走らせてきたのだ。",
    choices: ["一分を返しに行く", "一分を車掌に預ける"],
    results: [
      "蓮に電話をしよう。傘は返さなくていいと、今度は言える。",
      "この一分は、もう少しだけ列車に乗せておこう。",
    ],
    fragment: [
      "蓮の傘",
      "傘の下で、小鳥は初めて雪を見た。だから冬が好きなのだと、車掌は言う。",
    ],
  },
  {
    station: "巣の木",
    title: "最後の検札",
    flights: [741, 789, 825],
    intro: [
      "窓の外に、駅の屋根を越える大きな木。てっぺんに、空っぽの巣がひとつ。",
      "座席に古い写真。帽子をかぶる前の、まだ小さな小鳥が写っている。",
    ],
    talk: "「その写真を撮ったのは空。ぼくが車掌になる前の、最後の一枚さ」",
    aside: "「あの巣はね、杏が植えた木の上にあるんだ。ぼくは、帰りそびれた」",
    found: ["写真の裏に、検札の印が三つ。日付は、12月32日。"],
    reveal: [
      "印を押し終えると、切符の二つ目の欄に名前が浮かんだ。――私の名前だった。",
    ],
    epilogue:
      "「次の車掌が決まらないと、この線は終わらない。ぼくも、巣に帰れない」",
    choices: ["小鳥を巣に帰す方法を探す", "車掌の帽子を受け取る"],
    results: [
      "「……ありがとう。最後の便で、一緒に探そう」",
      "帽子は少し大きい。小鳥は「まだ早いよ」と笑った。",
    ],
    fragment: ["空っぽの巣", "杏の植えた木のてっぺん。小鳥が帰りそびれた家。"],
  },
  {
    station: "元日駅",
    title: "全員の忘れ物",
    flights: [2026, 2026, 2026],
    intro: [
      "最終便。座席には、手紙と時計と切符が、全員分そろっていた。",
      "電光掲示板の「12月32日」が、少しずつ薄れていく。",
    ],
    talk: "「全部拾えたら、元日に着く。……最後まで、よろしくね」",
    aside: "「ぼくが拾い集めた一分は、今夜ぜんぶ持ち主に返すんだ」",
    found: [
      "澪と約束した演奏会。空席は、私の隣にひとつ。",
      "父の時計が、もう一度。今度の裏蓋には、私の名前が彫ってある。",
      "杏の植えた木の葉が一枚、切符に挟まっていた。",
    ],
    reveal: [
      "封筒には、凪と紬と澪の名前。みんな、誰かに返事を書きかけていた。",
      "父の時計と蓮の時計が、同じ時刻を指した。間に合わなかった一分が、ひとつに重なる。",
      "最後の印を押すと、切符の二つの欄が、どちらも「元日」になった。",
    ],
    epilogue: "",
    choices: ["みんなを降ろす", "私が車掌になる"],
    results: ["", ""],
    fragment: ["", ""],
  },
];
export const FINALE = chapters.length - 1;

export const prologue = [
  "2026年、大晦日。",
  "言いそびれたこと、渡しそびれたもの、間に合わなかった待ち合わせ。",
  "今年に置いてきたものを抱えたまま、私は最終列車に乗った。",
];

/** 選択の傾向：0＝持ち帰る（届ける）、1＝預ける（残す）、2＝半分ずつ */
export const tallyNames = ["届けに行く年", "預けた年", "半分ずつの年"];
export const tallyLines = [
  "ポケットの中で、出しそびれた手紙があたたかい。今年は、ぜんぶ届けに行こう。",
  "置いてきたものは、置いてきた場所で、ちゃんと誰かが預かってくれている。",
  "持ち帰ったものと、預けたもの。半分ずつで、ちょうどいい一年だった。",
];
export const finaleNames = ["最後の乗客", "始発の車掌"];

export type Run = { ms: number; misses: number; hints: number; n: number };
export type Story = {
  v: 1;
  /** プロローグを見たか */
  intro: boolean;
  /** 解放済みの最も先の章 */
  ch: number;
  /** 乗車中の章 */
  at: number;
  /** 乗車中の便が物語の章か */
  active: boolean;
  cleared: number[];
  /** 章ごとの選択。-1 は未選択 */
  picks: number[];
  /** 章ごとに乗った難しさ。-1 は未乗車 */
  tiers: number[];
  /** 章ごとの検札印。-1 なし、0 通過、1 ヒントも誤答もなしで通過 */
  marks: number[];
  /** 見た物語の結末（0〜5） */
  seen: number[];
  /** いま乗っている章の集計 */
  run: Run;
};

const emptyRun = (): Run => ({ ms: 0, misses: 0, hints: 0, n: 0 });
const fill = () => Array<number>(chapters.length).fill(-1);
export function freshStory(): Story {
  return {
    v: 1,
    intro: false,
    ch: 0,
    at: 0,
    active: false,
    cleared: [],
    picks: fill(),
    tiers: fill(),
    marks: fill(),
    seen: [],
    run: emptyRun(),
  };
}

const int = (x: unknown, lo: number, hi: number) =>
  Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;
const list = (x: unknown, length: number, lo: number, hi: number) =>
  Array.isArray(x) && x.length === length && x.every((v) => int(v, lo, hi));
const set = (x: unknown, hi: number) =>
  Array.isArray(x) && x.length <= 16 && x.every((v) => int(v, 0, hi));

export function validateStory(v: unknown): Story {
  const s = v as Story;
  const n = chapters.length;
  if (
    !s ||
    typeof s !== "object" ||
    s.v !== 1 ||
    typeof s.intro !== "boolean" ||
    typeof s.active !== "boolean" ||
    !int(s.ch, 0, n - 1) ||
    !int(s.at, 0, s.ch) ||
    !set(s.cleared, n - 1) ||
    !list(s.picks, n, -1, 1) ||
    !list(s.tiers, n, -1, 2) ||
    !list(s.marks, n, -1, 1) ||
    !set(s.seen, 5) ||
    !s.run ||
    !int(s.run.ms, 0, 864e5) ||
    !int(s.run.misses, 0, 999) ||
    !int(s.run.hints, 0, 99) ||
    !int(s.run.n, 0, 9) ||
    s.cleared.some((c) => c > s.ch)
  )
    throw Error("invalid story");
  return {
    v: 1,
    intro: s.intro,
    ch: s.ch,
    at: s.at,
    active: s.active,
    cleared: [...new Set(s.cleared)].sort((a, b) => a - b),
    picks: [...s.picks],
    tiers: [...s.tiers],
    marks: [...s.marks],
    seen: [...new Set(s.seen)].sort((a, b) => a - b),
    run: {
      ms: s.run.ms,
      misses: s.run.misses,
      hints: s.run.hints,
      n: s.run.n,
    },
  };
}

export const STORY_KEY = "train26.story.v1";
export function loadStory(): Story {
  try {
    return validateStory(JSON.parse(localStorage.getItem(STORY_KEY) || "null"));
  } catch {
    return freshStory();
  }
}

export function flightFor(ch: number, tier: Tier) {
  return chapters[ch].flights[tier];
}

/** 章の便に乗る。進行中の集計は捨てる */
export function board(s: Story, ch: number, tier: Tier): Story {
  if (!int(ch, 0, s.ch)) return s;
  const tiers = [...s.tiers];
  tiers[ch] = tier;
  return { ...s, intro: true, at: ch, active: true, tiers, run: emptyRun() };
}

/** 謎または錠を1つ解いた記録を章の集計に足す */
export function log(
  s: Story,
  r: { ms: number; misses: number; hints: number },
): Story {
  if (!s.active) return s;
  return {
    ...s,
    run: {
      ms: Math.min(864e5, s.run.ms + Math.max(0, Math.round(r.ms))),
      misses: Math.min(999, s.run.misses + r.misses),
      hints: Math.min(99, s.run.hints + r.hints),
      n: Math.min(9, s.run.n + 1),
    },
  };
}

/** 章の終点で選択し、次の章を解放する */
export function arrive(s: Story, pick: 0 | 1): Story {
  if (!s.active || s.at >= FINALE) return s;
  const picks = [...s.picks],
    marks = [...s.marks];
  picks[s.at] = pick;
  const perfect = s.run.n > 0 && s.run.hints === 0 && s.run.misses === 0;
  marks[s.at] = Math.max(marks[s.at], perfect ? 1 : 0);
  return {
    ...s,
    picks,
    marks,
    cleared: [...new Set([...s.cleared, s.at])].sort((a, b) => a - b),
    ch: Math.max(s.ch, s.at + 1),
  };
}

export function tally(s: Story): 0 | 1 | 2 {
  const kept = s.picks.slice(0, FINALE).filter((p) => p === 0).length;
  return kept >= 4 ? 0 : kept <= 2 ? 1 : 2;
}

/** 終章の選択から物語の結末番号（0〜5）を決める */
export function conclude(s: Story, pick: 0 | 1): Story {
  if (!s.active || s.at !== FINALE) return s;
  const id = pick * 3 + tally(s),
    marks = [...s.marks],
    picks = [...s.picks];
  picks[FINALE] = pick;
  const perfect = s.run.n > 0 && s.run.hints === 0 && s.run.misses === 0;
  marks[FINALE] = Math.max(marks[FINALE], perfect ? 1 : 0);
  return {
    ...s,
    picks,
    marks,
    cleared: [...new Set([...s.cleared, FINALE])].sort((a, b) => a - b),
    seen: [...new Set([...s.seen, id])].sort((a, b) => a - b),
  };
}

export function endingTitle(id: number) {
  return finaleNames[Math.floor(id / 3)] + "・" + tallyNames[id % 3];
}

/** 終章の結末に添える、物語の選択による一行 */
export function coda(s: Story) {
  const last = s.picks[FINALE - 1],
    pick = s.picks[FINALE];
  if (last === 0 && pick === 0)
    return "朝の光の中、杏の木のてっぺんで、小さな影が羽をたたんだ。";
  if (last === 1 && pick === 1)
    return "帽子の裏の縫い取りに、私の名前が増えていた。";
  return "";
}

/** 保存された便と物語の整合を確かめる */
export function consistent(s: Story, n: number): Story {
  if (s.active && !chapters[s.at].flights.includes(n))
    return { ...s, active: false };
  return s;
}
