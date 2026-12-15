export const titles = ["届かなかった手紙", "止まった懐中時計", "小鳥の切符"],
  items = ["封筒", "懐中時計", "切符"],
  symbols = ["月", "雪", "星", "海", "花"],
  seals = ["春の桜", "夏の海", "秋の月", "冬の雪", "夜明けの星"],
  names = ["凪", "灯", "澪", "空", "紬", "律", "蓮", "杏", "葵"];
export function mission(n: number, stage = 0) {
  let k = n === 2026 ? [219, 431, 567][stage] : Math.floor((n - 1) / 3),
    r = n === 2026 ? stage : (n - 1) % 3,
    a = k % 15,
    b = Math.floor(k / 15) % 5,
    c = Math.floor(k / 75),
    wait = 1 + ((a * 3 + c) % 17),
    depart = 1439 - a,
    code =
      String(Math.floor(((depart + wait) % 1440) / 60)).padStart(2, "0") +
      String((depart + wait) % 60).padStart(2, "0");
  let key = (b + 1) * 10 + c + 1,
    seq = [a % 5, (Math.floor(a / 5) + 1 + a) % 5, (a + 4) % 5],
    rot = (b + c) % 5;
  let order = seq.map((x) => symbols[(x + rot) % 5]);
  let from = (a + 2) * 5,
    target = from + (b + 1) * 5 + c + 1;
  return {
    r,
    a,
    b,
    c,
    code,
    wait,
    depart,
    key,
    order,
    from,
    target,
    rot,
    seal: seals[b],
    who: names[c],
  };
}
export const time = (t: number) =>
  Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
export const winners = [
  ["海辺の返事", "来年の消印"],
  ["もう一度、朝", "父の時間"],
  ["ふたりの元日", "空の車掌席"],
  ["最後の乗客", "始発の車掌"],
];
export const memories = [
  [
    "凪は、転校の朝も私の分の席を取っていた。",
    "父と凪が最後に直した時計。裏蓋には小さな波の傷。",
    "凪が拾った白い羽は、今も駅の伝言板にある。",
  ],
  [
    "灯の店の閉店日、私はとうとう顔を出せなかった。",
    "灯が店を閉めるたび、父は時計を見て迎えに出た。",
    "灯のパン屋の軒先が、車掌の最初の家だった。",
  ],
  [
    "澪と約束した演奏会。空席は私の隣に一つ。",
    "澪の初舞台で、父は出番までの秒を数えていた。",
    "澪が吹く笛にだけ、小鳥は返事をする。",
  ],
  [
    "空が撮った卒業写真の端で、私だけが目を閉じていた。",
    "空のカメラには、時計を耳に当てる父が写っていた。",
    "空が撮った写真には、帽子をかぶる前の車掌がいる。",
  ],
  [
    "紬が貸してくれた赤いマフラー。返す口実を探して一年経った。",
    "父の時計の紐は、紬が編んだ赤い毛糸だ。",
    "紬の手縫いの帽子。裏には小さく車掌の名前。",
  ],
  [
    "律との漫才は、最後の一行が決まらないままだ。",
    "律の冗談に笑う父の声が、蓋を開けるたびに聞こえる。",
    "律が教えた発車の真似を、小鳥は今も覚えている。",
  ],
  [
    "蓮の引っ越しの日、さよならの代わりに傘を貸した。",
    "蓮が出発する朝、父は駅の時計を五度見上げた。",
    "蓮の傘の下で、小鳥は初めて雪を見た。",
  ],
  [
    "杏と植えた木が、今年ようやく駅の屋根を越えた。",
    "杏の背丈を測る柱に、父の時計が掛かっていた。",
    "杏の植えた木のてっぺんに、空っぽの巣がひとつ。",
  ],
  [
    "葵がくれた片道切符。あのとき、乗る勇気がなかった。",
    "葵の旅立ちに父が贈ったはずの時計が、ここにある。",
    "葵は毎朝、改札の端に米粒を三つ置いていた。",
  ],
];
export const opts = [
  ["手紙を届ける", "返事を車内に残す"],
  ["時計を持って降りる", "時計を座席に残す"],
  ["車掌と降りる", "切符を車掌に残す"],
  ["みんなを降ろす", "私が車掌になる"],
];
export const endings = [
  "改札の向こうで、相手も同じ封筒を握っていた。「先に謝るの、ずるいよ」",
  "次の大晦日。あの晩の私から「ちゃんと読んだよ」と一行だけ届いた。",
  "ホームで父と同じ歩幅の子が私を追い越した。時計は今も、一秒ずつ進んでいる。",
  "車窓の奥で、若い父が時計を拾った。あの日の待ち合わせに、今度は間に合う。",
  "白い羽が肩に触れた。「今日は休みです」。小鳥は帽子を脱いで、海へ飛び立った。",
  "笛が二度鳴った。空の座席に残した切符が、次の迷子を迎えに走り出す。",
  "封筒を抱く人、時計を巻く人、小さな車掌。最後に私が降りると、12月32日は時刻表から消えた。",
  "小さな帽子が、なぜかぴたりと合う。来年も誰かが迷うなら、私が迎えに行こう。",
];
export type Game = ReturnType<typeof fresh>;
export function fresh(n = 1, book: number[] = [], sound = false) {
  return {
    n,
    stage: 0,
    got: false,
    done: false,
    open: false,
    end: -1,
    book,
    sound,
  };
}
export function validate(v: unknown): Game {
  const g = v as Game;
  if (
    !g ||
    !Number.isInteger(g.n) ||
    g.n < 1 ||
    g.n > 2026 ||
    !Number.isInteger(g.stage) ||
    g.stage < 0 ||
    g.stage > (g.n === 2026 ? 2 : 0) ||
    !Array.isArray(g.book) ||
    !g.book.every((i) => Number.isInteger(i) && i >= 0 && i < 8) ||
    ![g.got, g.done, g.open, g.sound].every((x) => typeof x === "boolean") ||
    !Number.isInteger(g.end) ||
    g.end < -1 ||
    g.end > 7 ||
    (g.done && !g.got) ||
    (g.open && (!g.done || (g.n === 2026 && g.stage !== 2))) ||
    (g.end >= 0 && (!g.open || Math.floor(g.end / 2) !== route(g)))
  )
    throw Error("invalid");
  const { n, stage, got, done, open, end, book, sound } = g;
  return { n, stage, got, done, open, end, book: [...new Set(book)], sound };
}
export function route(g: Game) {
  return g.n === 2026 ? 3 : (g.n - 1) % 3;
}
export function load() {
  try {
    return validate(JSON.parse(localStorage.getItem("train26.v3") || "null"));
  } catch {
    return fresh();
  }
}
export type Mission = ReturnType<typeof mission>;
export function solve(m: Mission, value: string) {
  return (
    value.normalize("NFKC").trim() ===
    [
      String(m.key),
      String(m.target),
      [...m.order].reverse().join("") + (m.c + 1),
    ][m.r]
  );
}
export function unlock(g: Game, v: string) {
  if (
    !g.done ||
    g.open ||
    mission(g.n, g.stage).code !== (v === "2400" ? "0000" : v)
  )
    return g;
  return g.n === 2026 && g.stage < 2
    ? { ...g, stage: g.stage + 1, got: false, done: false }
    : { ...g, open: true };
}
export function finish(g: Game, i: 0 | 1) {
  const end = route(g) * 2 + i;
  return { ...g, end, book: [...new Set([...g.book, end])] };
}
