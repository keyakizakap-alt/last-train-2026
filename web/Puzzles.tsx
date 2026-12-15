import { useEffect, useState } from "react";
import { names, solve, symbols, time, type Mission } from "./game";
export function Puzzle({ m, pass }: { m: Mission; pass: () => void }) {
  const [input, set] = useState(""),
    [watch, tick] = useState(m.from),
    [hint, h] = useState(0),
    [msg, say] = useState("");
  const check = (answer: string) =>
    solve(m, answer)
      ? pass()
      : say(
          [
            "切手の種類、宛先の順に2桁で。",
            "鐘と足音をもう一度数えよう。",
            "印の順番と席番号を確かめよう。",
          ][m.r],
        );
  const hints = [
    [
      "切手と宛名を数字に変えよう。",
      "十の位は " + (m.b + 1),
      "私書箱は " + m.key,
    ],
    [
      "最初の分数に足すよ。",
      "鐘で " + (m.b + 1) * 5 + " 分進む。",
      m.target + " 分に合わせよう。",
    ],
    [
      "右端から押そう。",
      "最初は " + m.order[2],
      [...m.order].reverse().join("→") + "、席は " + (m.c + 1),
    ],
  ][m.r];
  return (
    <>
      <h2>{["駅の私書箱", "時を巻く", "帰りの検札"][m.r]}</h2>
      {m.r === 0 ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            check(input);
          }}
        >
          <p>
            十の位は切手の季節順。
            <br />
            一の位は宛先の席番号。
          </p>
          <div className="paper">
            春 1　夏 2　秋 3　冬 4　夜明け 5<hr />
            {names.map((n, i) => n + (i + 1)).join(" ")}
          </div>
          <p>
            {m.seal}　／　{m.who} 宛
          </p>
          <input
            aria-label="私書箱番号"
            placeholder="2桁"
            inputMode="numeric"
            maxLength={2}
            value={input}
            onChange={(e) => set(e.target.value)}
          />{" "}
          <button className="gold">封を開ける</button>
        </form>
      ) : m.r === 1 ? (
        <>
          <p>
            止まった針は {m.from} 分。
            <br />
            {m.seal}の鐘が {m.b + 1} 回、各5分進む。
            <br />
            {m.who}の足音が {m.c + 1} 歩、各1分進む。
          </p>
          <div className="paper text-2xl">{watch} 分</div>
          <nav>
            {[-5, -1, 1, 5].map((d) => (
              <button
                key={d}
                disabled={watch + d < 0 || watch + d > 120}
                onClick={() => tick(watch + d)}
              >
                {d > 0 ? "+" : ""}
                {d}
              </button>
            ))}
          </nav>
          <button className="gold" onClick={() => check(String(watch))}>
            針を合わせる
          </button>
        </>
      ) : (
        <>
          <div className="paper">{m.order.join(" → ")}</div>
          <p>
            帰りの印を逆順に押そう。
            <br />
            {m.who}の席は {m.c + 1} 番。最後にその番号を選ぶ。
          </p>
          <p>{input.padEnd(3, "○").split("").join("　")}</p>
          {input.length < 3 ? (
            <nav>
              {symbols.map((s) => (
                <button key={s} onClick={() => set(input + s)}>
                  {s}
                </button>
              ))}
            </nav>
          ) : (
            <>
              <strong>席番号を選ぶ</strong>
              <div className="mx-auto my-2 grid max-w-64 grid-cols-3 gap-2">
                {names.map((n, i) => (
                  <button key={n} onClick={() => check(input + (i + 1))}>
                    {i + 1}
                  </button>
                ))}
              </div>
            </>
          )}
          <button
            onClick={() => {
              set("");
              say("");
            }}
          >
            押し直す
          </button>
        </>
      )}
      <button
        onClick={() => {
          say(hints[Math.min(hint, 2)]);
          h(hint + 1);
        }}
      >
        ヒント
      </button>
      <p role="status">{msg}</p>
    </>
  );
}
const lines: Record<string, string[]> = {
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
};
export function Lock({
  m,
  pass,
  ai,
  values,
  set,
}: {
  m: Mission;
  pass: (v: string) => boolean;
  ai: boolean;
  values: number[];
  set: (d: number[]) => void;
}) {
  const [msg, say] = useState(""),
    [level, h] = useState(0),
    [previous, prev] = useState("none"),
    [errors, count] = useState(0),
    [mistake, why] = useState("none"),
    [busy, wait] = useState(false);
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);
  function spin(i: number, d: number) {
    set(values.map((v, j) => (j === i ? v + d : v)));
    say("");
  }
  function check() {
    const v = values.map((x) => ((x % 10) + 10) % 10).join("");
    if (pass(v)) return;
    count(errors + 1);
    why(
      v === time(m.depart).replace(":", "")
        ? "departure"
        : +v.slice(2) >= 60
          ? "carry"
          : "other",
    );
    say("まだ開かない。到着時刻をもう一度。");
  }
  async function tip() {
    if (busy) return;
    const fixed = [
      "所要時間を足すよ。",
      "60分で次の時間。24時は00時。",
      "到着は " + m.code,
    ][Math.min(2, level)];
    h(level + 1);
    if (!ai || level >= 2) return say(fixed);
    wait(true);
    const request = new AbortController();
    controller.signal.addEventListener("abort", () => request.abort(), {
      once: true,
    });
    let timer = 0;
    try {
      const token = await Promise.race([
        import("./cloud").then((c) => c.session()),
        new Promise<never>((_, reject) => {
          timer = window.setTimeout(() => {
            request.abort();
            reject();
          }, 5000);
        }),
      ]);
      const res = await fetch("/api/hint", {
        method: "POST",
        signal: request.signal,
        headers: {
          Authorization: "Bearer " + token.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          level: level + 1,
          mistake,
          previous,
          attempts: errors === 0 ? "zero" : errors === 1 ? "one" : "many",
        }),
      });
      const result = await res.json(),
        id = result.hintId;
      if (
        !res.ok ||
        result.source !== "adaption" ||
        typeof id !== "string" ||
        !Object.hasOwn(lines, id) ||
        id === previous
      )
        throw Error();
      prev(id);
      say("小鳥のAIヒント　" + lines[id][level]);
    } catch {
      say("通常ヒント　" + fixed);
    } finally {
      clearTimeout(timer);
      wait(false);
    }
  }
  return (
    <>
      <h2>到着時刻を入力</h2>
      <p>
        {time(m.depart)} 発　／　所要 {m.wait} 分　／　24時間制
      </p>
      <div className="disc flex justify-center gap-2">
        {values.map((n, i) => (
          <div key={i} className="grid">
            <button
              aria-label={i + 1 + "桁目を進める"}
              onClick={() => spin(i, 1)}
            >
              ▲
            </button>
            <button
              className="well"
              aria-label={i + 1 + "桁目 " + (((n % 10) + 10) % 10)}
              onClick={() => spin(i, 1)}
            >
              <span
                className="roll"
                style={{
                  transform: "translateZ(-80px) rotateX(" + n * 36 + "deg)",
                }}
              >
                {Array.from({ length: 10 }, (_, k) => (
                  <span
                    key={k}
                    style={{
                      transform: "rotateX(" + -36 * k + "deg) translateZ(80px)",
                    }}
                  >
                    {k}
                  </span>
                ))}
              </span>
            </button>
            <button
              aria-label={i + 1 + "桁目を戻す"}
              onClick={() => spin(i, -1)}
            >
              ▼
            </button>
          </div>
        ))}
      </div>
      <button className="gold" onClick={check}>
        解錠
      </button>
      <button disabled={busy} onClick={tip}>
        {busy ? "車掌が考えています…" : "ヒント"}
      </button>
      <p role="status">{msg}</p>
    </>
  );
}
