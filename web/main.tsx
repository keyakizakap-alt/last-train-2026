import { lazy, Suspense, useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  load,
  fresh,
  route,
  mission,
  titles,
  items,
  memories,
  time,
  unlock,
  opts,
  finish,
  winners,
  endings,
} from "./game";
import { Puzzle, Lock } from "./Puzzles";
import "./style.css";
const Artifact = lazy(() =>
  import("./Artifact").catch(() => ({ default: () => <></> })),
);
const online = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
type View =
  | "room"
  | "menu"
  | "pick"
  | "door"
  | "puzzle"
  | "clue"
  | "lock"
  | "album"
  | "next"
  | "choice"
  | "ending"
  | "help";
let context: AudioContext | undefined;
function ping(freq = 590) {
  try {
    const a = (context ??= new AudioContext()),
      o = a.createOscillator(),
      v = a.createGain();
    o.frequency.value = freq;
    v.gain.value = 0.05;
    v.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.45);
    o.connect(v);
    v.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.5);
  } catch {}
}
function App() {
  const [g, save] = useState(load),
    [view, go] = useState<View>(g.end >= 0 ? "ending" : "room"),
    [ai, toggle] = useState(false),
    [note, say] = useState(""),
    [busy, wait] = useState(false),
    [digits, set] = useState([2, 3, 4, 0]),
    [volatile, warn] = useState(false);
  const m = mission(g.n, g.stage),
    r = m.r,
    item = items[r],
    title = titles[r],
    menu = useRef<HTMLDialogElement>(null),
    track = useRef<HTMLDivElement>(null);
  const [shift, pan] = useState(innerWidth < innerHeight ? 0.29 : 0),
    start = useRef(0);
  const [width, resize] = useState(innerWidth);
  useEffect(() => {
    function fit() {
      resize(innerWidth);
    }
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("train26.v3", JSON.stringify(g));
    } catch {
      warn(true);
    }
  }, [g]);
  useEffect(() => {
    const d = menu.current!;
    say("");
    if (view === "room") d.close();
    else {
      if (!d.open) d.showModal();
      d.scrollTop = 0;
      d.focus();
    }
  }, [view, g.stage]);
  const close = () => go("room");
  function ride(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 2026)
      return say("1〜2026の整数を入力してください。");
    save(fresh(n, g.book, g.sound));
    set([2, 3, 4, 0]);
    pan(width < innerHeight ? 0.29 : 0);
    close();
  }
  function pick() {
    save({ ...g, got: true });
    go("pick");
  }
  const puzzle = () => go(!g.got ? "help" : g.done ? "clue" : "puzzle"),
    door = () => go(g.done ? "lock" : "door");
  function pass(v: string) {
    const n = unlock(g, v);
    if (n === g) return false;
    save(n);
    set([2, 3, 4, 0]);
    if (g.sound) ping(960);
    pan(0);
    go(n.open ? "room" : "next");
    return true;
  }
  async function sync(read: boolean) {
    if (
      !confirm(
        read
          ? "端末の進行をバックアップから復元しますか？"
          : "匿名の保存先に現在の進行を保存しますか？ 以前のバックアップは置き換わります。",
      )
    )
      return;
    wait(true);
    try {
      const s = await (await import("./cloud")).backup(read ? undefined : g);
      if (read) {
        save(s);
        set([2, 3, 4, 0]);
        go(s.end >= 0 ? "ending" : "room");
      } else say("保存しました。");
    } catch {
      say("保存先または記録を確認できません。端末の進行はそのままです。");
    } finally {
      wait(false);
    }
  }
  const roomWidth = Math.max(width * 1.09, innerHeight * 1.68),
    limit = (roomWidth - width) / 2;
  return (
    <main
      onClickCapture={(e) => {
        if (g.sound && (e.target as HTMLElement).closest("button")) ping();
      }}
    >
      <div
        className="world"
        ref={track}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          start.current =
            e.clientX - Math.max(-limit, Math.min(limit, shift * roomWidth));
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            pan(
              Math.min(limit, Math.max(-limit, e.clientX - start.current)) /
                roomWidth,
            );
        }}
      >
        {!g.open ? (
          <div
            className="rail"
            style={{
              width: roomWidth,
              height: roomWidth / 1.6,
              left:
                width / 2 +
                Math.min(limit, Math.max(-limit, shift * roomWidth)),
            }}
          >
            <div className="night" />
            <button className="spot left-[25%] top-[65%]" onClick={pick}>
              {item}
            </button>
            <button className="spot left-[48%] top-[45%]" onClick={puzzle}>
              車掌の伝言
            </button>
            <button className="spot left-[86%] top-[55%]" onClick={door}>
              扉の錠
            </button>
          </div>
        ) : (
          <div className="day" />
        )}
      </div>
      <header className="flex items-center justify-between">
        <div>
          <h1>年越し終電</h1>
          <small>
            {g.open ? "2027.01.01" : "2026.12.32"}　／　第 {g.n} 便
          </small>
        </div>
        <div className="flex gap-2">
          {!g.open && <button onClick={() => go("help")}>ヒント</button>}
          <button onClick={() => go("menu")}>乗車帳</button>
        </div>
      </header>
      <footer>
        {volatile && <div>この端末には保存できません</div>}
        <div className="caption">
          {g.open ? (
            "あけまして、おめでとう。"
          ) : (
            <>
              {g.n === 2026 ? "特別便 " + (g.stage + 1) + "/3　" : ""}
              {title}
              <br />
              {g.done
                ? "錠に、到着時刻を合わせよう。"
                : g.got
                  ? "車掌の伝言を読み解こう。"
                  : "次は、12月32日。座席に何かある。"}
            </>
          )}
        </div>
        <nav>
          {g.open ? (
            <button
              className="gold"
              onClick={() => go(g.end >= 0 ? "ending" : "choice")}
            >
              {g.end >= 0 ? "結末を見る" : "ホームに降りる →"}
            </button>
          ) : (
            <>
              <button onClick={pick}>座席を調べる</button>
              <button
                className="gold"
                onClick={g.done ? door : g.got ? puzzle : pick}
              >
                {g.done ? "扉の錠" : g.got ? "手がかりを解く" : item + "を拾う"}
              </button>
              <button onClick={door}>扉を調べる</button>
            </>
          )}
        </nav>
      </footer>
      <dialog
        ref={menu}
        aria-label="年越し終電"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy && view !== "next") close();
        }}
      >
        <small>第 {g.n} 便</small>
        {view === "menu" && (
          <>
            <h2>乗車帳</h2>
            <p>乗り直すと途中の進行は戻ります。</p>
            <fieldset disabled={busy}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  ride(Number(new FormData(e.currentTarget).get("n")));
                }}
              >
                <input
                  name="n"
                  aria-label="便番号"
                  type="number"
                  defaultValue={g.n}
                  min={1}
                  max={2026}
                  required
                />{" "}
                号　<button className="gold">乗る</button>
              </form>
              <nav>
                {titles.map((t, i) => (
                  <button
                    key={t}
                    onClick={() =>
                      ride(Math.floor(Math.random() * 675) * 3 + i + 1)
                    }
                  >
                    {t}
                  </button>
                ))}
              </nav>
              <button onClick={() => ride(2026)}>2026号　全員の忘れ物</button>
              <button onClick={() => go("album")}>
                結末の記録　{g.book.length} / 8
              </button>
              <button
                onClick={() => {
                  if (!g.sound) ping();
                  save({ ...g, sound: !g.sound });
                }}
              >
                音　{g.sound ? "オン" : "オフ"}
              </button>
            </fieldset>
            {online && (
              <fieldset disabled={busy}>
                <p>匿名保存はこのブラウザの認証が必要です。</p>
                <nav>
                  <button onClick={() => sync(false)}>クラウド保存</button>
                  <button onClick={() => sync(true)}>復元</button>
                </nav>
                {import.meta.env.VITE_AI_ENABLED === "true" && (
                  <label>
                    <input
                      type="checkbox"
                      checked={ai}
                      onChange={(e) => toggle(e.target.checked)}
                    />{" "}
                    小鳥のAIヒント
                    <br />
                    匿名認証を使い、誤答の種類・回数区分とヒント段階・前回の候補をAdaptionへ送ります。
                  </label>
                )}
              </fieldset>
            )}
            <p role="status">{note}</p>
          </>
        )}
        {view === "album" && (
          <>
            <h2>結末の記録</h2>
            {winners.map((a, i) => (
              <p key={i}>
                {titles[i] || "2026号"}
                <br />
                <small>
                  {a
                    .map((v, j) => (g.book.includes(i * 2 + j) ? v : "？？？"))
                    .join("　／　")}
                </small>
              </p>
            ))}
            <button onClick={() => go("menu")}>乗車帳に戻る</button>
          </>
        )}
        {view === "pick" && (
          <>
            <h2>{title}</h2>
            <Suspense fallback={null}>
              <Artifact kind={r} />
            </Suspense>
            <div className="paper">
              {
                [
                  m.who + "へ　／　" + m.seal + "の切手",
                  m.who + "の刻印　／　残り " + m.from + " 分",
                  m.who + "　／　" + m.order.join(" → "),
                ][r]
              }
            </div>
            <p>{memories[m.c][r]}</p>
            <button className="gold" onClick={puzzle}>
              車掌の伝言へ
            </button>
          </>
        )}
        {(view === "door" || view === "help") && (
          <>
            <h2>{view === "door" ? "扉は閉まっている" : "小鳥の車掌"}</h2>
            <p>
              {!g.got
                ? "まず座席の忘れ物を調べよう。"
                : !g.done
                  ? "車掌の伝言に手がかりがあるよ。"
                  : "発車時刻に所要時間を足すんだ。"}
            </p>
            <button
              className="gold"
              onClick={!g.got ? pick : g.done ? door : puzzle}
            >
              {g.got ? "案内して" : "座席を調べる"}
            </button>
          </>
        )}
        {view === "puzzle" && (
          <Puzzle
            m={m}
            pass={() => {
              save({ ...g, done: true });
              go("clue");
            }}
          />
        )}
        {view === "clue" && (
          <>
            <h2>車掌の時刻表</h2>
            <div className="paper">
              {m.seal}便　{time(m.depart)} 発　所要 {m.wait} 分
            </div>
            <p>
              {
                [
                  "「ごめん。会いたかった。」差出人は、一年前の私だった。",
                  "針が動いた。父が迎えに来るはずだった夜の音がする。",
                  "切符は二人分。車掌もずっと、家に帰れずにいた。",
                ][r]
              }
            </p>
            <button className="gold" onClick={door}>
              扉の錠へ
            </button>
          </>
        )}
        {view === "lock" && (
          <Lock m={m} ai={ai} pass={pass} values={digits} set={set} />
        )}
        {view === "next" && (
          <>
            <h2>まだ、降りられない。</h2>
            <p>
              {g.stage === 1
                ? "封筒の底から、秒針の音がする。父の忘れ物を探さなきゃ。"
                : "時計の蓋に白い羽が一枚。最後の乗客には、まだ切符がない。"}
            </p>
            <button
              className="gold"
              onClick={() => {
                pan(0.29);
                close();
              }}
            >
              次の座席へ
            </button>
          </>
        )}
        {view === "choice" && (
          <>
            <h2>元日駅で、何を残す？</h2>
            {opts[route(g)].map((t, i) => (
              <button
                key={t}
                onClick={() => {
                  save(finish(g, i === 0 ? 0 : 1));
                  go("ending");
                }}
              >
                {t}
              </button>
            ))}
          </>
        )}
        {view === "ending" && (
          <>
            <h2>{winners[route(g)][g.end % 2]}</h2>
            <div className="paper">元日駅　2027.01.01　脱出記念</div>
            <p>{endings[g.end]}</p>
            <button className="gold" onClick={() => ride((g.n % 2026) + 1)}>
              次の便へ
            </button>
            <button onClick={() => go("choice")}>別の選択を試す</button>
            <button onClick={() => go("menu")}>乗車帳</button>
          </>
        )}
        {view !== "next" && (
          <button disabled={busy} onClick={close}>
            {view === "menu" ? "戻る" : "車内に戻る"}
          </button>
        )}
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
