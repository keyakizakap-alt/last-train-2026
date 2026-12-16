import { useEffect, useRef, useState, type ReactNode } from "react";
import { names, solve, symbols, time, type Mission } from "../game";
import type { Kind, Solve } from "../adapt";
import type { Tier } from "../story";
import {
  answerLine,
  attemptsBucket,
  classify,
  hintIds,
  hintLines,
  kindOf,
  localHint,
} from "../hints";
import { advise } from "../advisor";

const clueNames = ["手がかり 多め", "手がかり ふつう", "手がかり 少なめ"];
const seasons = ["春", "夏", "秋", "冬", "夜明け"];

/** ヒントの段階・誤答・経過時間を見守り、難しさに応じて声をかける */
function useCoach(kind: Kind, m: Mission, ai: boolean, tier: Tier) {
  const [level, setLevel] = useState(0),
    [previous, setPrevious] = useState("none"),
    [mistake, setMistake] = useState("none"),
    [misses, setMisses] = useState(0),
    [busy, setBusy] = useState(false),
    [msg, say] = useState(""),
    started = useRef(performance.now());
  const [controller] = useState(() => new AbortController());
  useEffect(() => () => controller.abort(), [controller]);

  async function hint(mk = mistake, n = misses, lead = "") {
    if (busy) return;
    const next = Math.min(level + 1, 3) as 1 | 2 | 3;
    setLevel(next);
    if (next === 3) return say(lead + "答え　" + answerLine(kind, m));
    let id: string = localHint(kind, mk, next, previous),
      label = "ヒント " + next + "/3";
    if (ai) {
      setBusy(true);
      const got = await advise(
        {
          kind: "hint",
          puzzle: kind,
          level: next,
          mistake: mk,
          attempts: attemptsBucket(n),
          previous,
        },
        hintIds[kind],
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setBusy(false);
      if (got) {
        id = got;
        label = "小鳥のAIヒント";
      } else label = "通常ヒント";
    }
    setPrevious(id);
    say(lead + label + "　" + hintLines(kind, id, m)[next - 1]);
  }

  function miss(mk: string, text: string) {
    const n = misses + 1;
    setMisses(n);
    setMistake(mk);
    // やさしい：最初の誤答で、誤答の種類に合ったヒントを自動で出す
    if (tier === 0 && level === 0) return void hint(mk, n, text + "\n");
    // ふつう：3回目の誤答でヒントを勧める。手強い：声はかけない
    if (tier === 1 && n >= 3 && level === 0)
      return say(text + "\n下のヒントで、小鳥に聞いてみる？");
    say(text);
  }

  const result = (): Omit<Solve, "kind"> => ({
    ms: Math.round(performance.now() - started.current),
    misses,
    hints: level,
  });
  return { msg, say, hint, miss, busy, level, result };
}

function HintButton({ coach }: { coach: ReturnType<typeof useCoach> }) {
  return (
    <button disabled={coach.busy} onClick={() => coach.hint()}>
      {coach.busy
        ? "車掌が考えています…"
        : coach.level >= 3
          ? "答えをもう一度"
          : "ヒント"}
    </button>
  );
}

const Tag = ({ tier }: { tier: Tier }) => (
  <small className="tag" data-tier={tier}>
    {clueNames[tier]}
  </small>
);

export function Puzzle({
  m,
  tier,
  ai,
  pass,
}: {
  m: Mission;
  tier: Tier;
  ai: boolean;
  pass: (s: Solve) => void;
}) {
  const kind = kindOf(m.r),
    coach = useCoach(kind, m, ai, tier);
  const [input, set] = useState(""),
    [watch, tick] = useState(m.from);
  const check = (answer: string) =>
    solve(m, answer)
      ? pass({ kind, ...coach.result() })
      : coach.miss(
          classify(kind, m, answer),
          [
            "まだ開かない。切手の種類、宛先の順に2桁で。",
            "針は止まったまま。鐘と足音をもう一度数えよう。",
            "検札が通らない。印の順番と席番号を確かめよう。",
          ][m.r],
        );
  const mark = (on: boolean, text: ReactNode) =>
    on && tier === 0 ? <mark>{text}</mark> : text;
  let body: ReactNode;
  if (m.r === 0)
    body = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(input);
        }}
      >
        <p>
          {tier === 2
            ? "季節が十を、宛名が一を数える。"
            : "十の位は切手の季節順。\n一の位は宛先の席番号。"}
        </p>
        <div className="paper">
          {seasons.map((s, i) => (
            <span key={s}>
              {mark(i === m.b, s + " " + (i + 1))}
              {i < 4 ? "　" : ""}
            </span>
          ))}
          <hr />
          {names.map((n, i) => (
            <span key={n}>
              {mark(i === m.c, n + (i + 1))}
              {i < 8 ? " " : ""}
            </span>
          ))}
        </div>
        <p>
          {m.seal}　／　{m.who} 宛
        </p>
        {tier === 0 && (
          <p className="memo">十の位 ＝ 季節の番号　一の位 ＝ 席番号</p>
        )}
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
    );
  else if (m.r === 1)
    body = (
      <>
        <p>
          {tier === 2
            ? `止まった針は ${m.from} 分。\n${m.seal}の鐘が ${m.b + 1} 回、${m.who}の足音が ${m.c + 1} 歩。\n鐘ひとつは片手の指の数、足音ひとつは針ひと目盛り。`
            : `止まった針は ${m.from} 分。\n${m.seal}の鐘が ${m.b + 1} 回、各5分進む。\n${m.who}の足音が ${m.c + 1} 歩、各1分進む。`}
        </p>
        {tier === 0 && (
          <p className="memo">
            計算メモ　{m.from} 分 ＋ 鐘 {m.b + 1}×5 分 ＋ 足音 {m.c + 1}×1 分
          </p>
        )}
        <div className="paper text-2xl" aria-live="polite">
          {watch} 分
        </div>
        <nav>
          {[-5, -1, 1, 5].map((d) => (
            <button
              key={d}
              aria-label={(d > 0 ? d + "分進める" : -d + "分戻す")}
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
    );
  else
    body = (
      <>
        <div className="paper">
          {tier === 0
            ? m.order.map((s, i) => "①②③"[i] + " " + s).join(" → ")
            : m.order.join(" → ")}
        </div>
        <p>
          {tier === 0
            ? `帰りの印を逆順に押そう。\n行きの右端「${m.order[2]}」から押す。\n${m.who}の席は ${m.c + 1} 番。最後にその番号を選ぶ。`
            : tier === 2
              ? `帰りの検札は、行きの鏡写し。\n最後に、${m.who}の席の番号を。`
              : `帰りの印を逆順に押そう。\n${m.who}の席は ${m.c + 1} 番。最後にその番号を選ぶ。`}
        </p>
        <p aria-live="polite">{input.padEnd(3, "○").split("").join("　")}</p>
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
            coach.say("");
          }}
        >
          押し直す
        </button>
      </>
    );
  return (
    <>
      <Tag tier={tier} />
      <h2>{["駅の私書箱", "時を巻く", "帰りの検札"][m.r]}</h2>
      {body}
      <HintButton coach={coach} />
      <p role="status">{coach.msg}</p>
    </>
  );
}

export function Lock({
  m,
  tier,
  pass,
  ai,
  values,
  set,
}: {
  m: Mission;
  tier: Tier;
  pass: (v: string, s: Solve) => boolean;
  ai: boolean;
  values: number[];
  set: (d: number[]) => void;
}) {
  const coach = useCoach("lock", m, ai, tier);
  function spin(i: number, d: number) {
    set(values.map((v, j) => (j === i ? v + d : v)));
    coach.say("");
  }
  function check() {
    const v = values.map((x) => ((x % 10) + 10) % 10).join("");
    if (pass(v, { kind: "lock", ...coach.result() })) return;
    coach.miss(
      classify("lock", m, v),
      "まだ開かない。到着時刻をもう一度。",
    );
  }
  return (
    <>
      <Tag tier={tier} />
      <h2>{tier === 2 ? "扉の錠" : "到着時刻を入力"}</h2>
      {tier === 0 ? (
        <p>
          {time(m.depart)} 発 ＋ {m.wait} 分 ＝ 到着時刻
          <br />
          <small>60分で次の時、24時は00時。</small>
        </p>
      ) : tier === 2 ? (
        <p>
          {m.seal}便　{time(m.depart)} 発　所要 {m.wait} 分
          <br />
          <small>錠は、この便が着く時刻を待っている。</small>
        </p>
      ) : (
        <p>
          {time(m.depart)} 発　／　所要 {m.wait} 分　／　24時間制
        </p>
      )}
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
      <HintButton coach={coach} />
      <p role="status">{coach.msg}</p>
    </>
  );
}
