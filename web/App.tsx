import { lazy, Suspense, useEffect, useRef, useState } from "react";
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
import {
  arrive,
  board,
  chapters,
  conclude,
  consistent,
  FINALE,
  flightFor,
  freshStory,
  loadStory,
  log,
  STORY_KEY,
  tierNames,
  type Tier,
} from "./story";
import {
  buckets,
  freshProfile,
  loadProfile,
  nearby,
  PROFILE_KEY,
  reason,
  record,
  runBuckets,
  suggest,
  tierIds,
  voiceFor,
  voiceIds,
  type Pref,
  type Solve,
  type Source,
  type TierId,
  type VoiceId,
} from "./adapt";
import { advise, aiAvailable } from "./advisor";
import { Puzzle, Lock } from "./components/Puzzles";
import { RouteMap } from "./components/RouteMap";
import { Album, Menu, Tune } from "./components/Menu";
import {
  chapterLabel,
  ChapterIntro,
  Epilogue,
  Prologue,
  StoryEnding,
  type Landing,
  type Pace,
} from "./components/Scenes";

const Artifact = lazy(() =>
  import("./components/Artifact").catch(() => ({ default: () => <></> })),
);
const online = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);
type View =
  | "room"
  | "menu"
  | "map"
  | "tune"
  | "album"
  | "prologue"
  | "chapter"
  | "pick"
  | "door"
  | "puzzle"
  | "clue"
  | "lock"
  | "next"
  | "choice"
  | "epilogue"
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
function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function App() {
  const [init] = useState(() => {
    const g = load();
    return { g, story: consistent(loadStory(), g.n), profile: loadProfile() };
  });
  const [g, save] = useState(init.g),
    [story, setStory] = useState(init.story),
    [profile, setProfile] = useState(init.profile),
    [view, go] = useState<View>(
      init.g.end >= 0
        ? "ending"
        : !init.story.intro && !init.g.got && !init.g.open
          ? "prologue"
          : "room",
    ),
    [ai, toggle] = useState(false),
    [note, say] = useState(""),
    [busy, wait] = useState(false),
    [digits, set] = useState([2, 3, 4, 0]),
    [volatile, warn] = useState(false),
    [pace, setPace] = useState<Pace | null>(null),
    [landing, setLanding] = useState<Landing | null>(null),
    [back, setBack] = useState<View>("menu");
  const m = mission(g.n, g.stage),
    r = m.r,
    item = items[r],
    chapter = story.active ? chapters[story.at] : null,
    finale = story.active && story.at === FINALE,
    // 途中の駅では昼（元日駅）の景色にしない
    dawn = g.open && !(story.active && story.at < FINALE),
    tier = (
      story.active && story.tiers[story.at] >= 0
        ? story.tiers[story.at]
        : profile.tier
    ) as Tier,
    progress = (g.got || g.stage > 0) && !g.open,
    tuneLabel =
      tierNames[profile.tier] + (profile.mode < 0 ? "・自動" : "・固定"),
    menu = useRef<HTMLDialogElement>(null);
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
    if (!persist("train26.v3", g)) warn(true);
  }, [g]);
  useEffect(() => {
    if (!persist(STORY_KEY, story)) warn(true);
  }, [story]);
  useEffect(() => {
    if (!persist(PROFILE_KEY, profile)) warn(true);
  }, [profile]);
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
  function reset(n: number) {
    save(fresh(n, g.book, g.sound));
    set([2, 3, 4, 0]);
    pan(width < innerHeight ? 0.29 : 0);
  }
  function ride(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 2026)
      return say("1〜2026の整数を入力してください。");
    reset(n);
    setStory((s) => ({ ...s, intro: true, active: false }));
    close();
  }
  /** 章の便に乗る。難しさは解き方から決め、AIがオンなら Adaption にも見立てを聞く */
  async function begin(ch: number, opt: { pref?: Pref; force?: boolean } = {}) {
    if (busy) return;
    if (
      !opt.force &&
      progress &&
      !confirm("いまの便の途中経過は戻ります。乗り換えますか？")
    )
      return;
    wait(true);
    const p = { ...profile, pref: opt.pref ?? profile.pref },
      from = p.tier;
    let to = suggest(p),
      source: Source =
        p.mode >= 0 ? "manual" : p.runs === 0 ? "first" : "local";
    if (ai && source === "local") {
      const id = await advise(
        { kind: "pace", ...buckets(p), tier: tierIds[from] },
        nearby(from).map((t) => tierIds[t]),
      );
      if (id) {
        to = tierIds.indexOf(id as TierId) as Tier;
        source = "ai";
      }
    }
    setProfile({ ...p, tier: to });
    setStory((s) => board(s, ch, to));
    reset(flightFor(ch, to));
    setPace({ tier: to, reason: reason(from, to, source), source });
    setLanding(null);
    wait(false);
    go("chapter");
  }
  function solved(s: Solve) {
    setProfile((p) => {
      const q = record(p, s);
      // 自由便では解くたびに手がかりの量を合わせる。物語の便は章のあいだ固定
      return story.active ? q : { ...q, tier: suggest(q) };
    });
    setStory((st) => log(st, s));
  }
  function pick() {
    save({ ...g, got: true });
    go("pick");
  }
  const puzzle = () => go(!g.got ? "help" : g.done ? "clue" : "puzzle"),
    door = () => go(g.done ? "lock" : "door");
  function pass(v: string, s: Solve) {
    const n = unlock(g, v);
    if (n === g) return false;
    solved(s);
    save(n);
    set([2, 3, 4, 0]);
    if (g.sound) ping(960);
    pan(0);
    go(
      !n.open
        ? "next"
        : story.active && story.at < FINALE
          ? "epilogue"
          : "room",
    );
    return true;
  }
  async function land(choice: 0 | 1) {
    if (busy) return;
    const run = runBuckets(story.run, profile.pref);
    setStory((s) => arrive(s, choice));
    let voice: VoiceId = voiceFor(run),
      source: Source = "local";
    if (ai) {
      wait(true);
      const id = await advise({ kind: "voice", ...run }, voiceIds);
      wait(false);
      if (id) {
        voice = id as VoiceId;
        source = "ai";
      }
    }
    setLanding({ pick: choice, voice, source });
  }
  function decide(i: 0 | 1) {
    save(finish(g, i));
    if (finale) setStory((s) => conclude(s, i));
    go("ending");
  }
  async function sync(read: boolean) {
    if (
      !confirm(
        read
          ? "端末の進行・物語・解き方の記録をバックアップから復元しますか？"
          : "匿名の保存先に、進行・物語・解き方の記録を保存しますか？ 以前のバックアップは置き換わります。",
      )
    )
      return;
    wait(true);
    try {
      const b = await (await import("./cloud")).backup(
        read ? undefined : { game: g, story, profile },
      );
      if (read) {
        save(b.game);
        setStory((s) => consistent(b.story ?? s, b.game.n));
        if (b.profile) setProfile(b.profile);
        set([2, 3, 4, 0]);
        go(b.game.end >= 0 ? "ending" : "room");
      } else say("保存しました。");
    } catch {
      say("保存先または記録を確認できません。端末の進行はそのままです。");
    } finally {
      wait(false);
    }
  }
  function sub(v: View) {
    setBack(view);
    go(v);
  }
  const roomWidth = Math.max(width * 1.09, innerHeight * 1.68),
    limit = (roomWidth - width) / 2;
  const caption = g.open ? (
    dawn ? (
      "あけまして、おめでとう。"
    ) : (
      <>
        {chapterLabel(story.at)}　{chapter!.station}駅
        <br />
        扉が開いた。ホームに降りよう。
      </>
    )
  ) : (
    <>
      {story.active
        ? chapterLabel(story.at) + "　" + chapter!.station + "駅　"
        : ""}
      {g.n === 2026 ? "特別便 " + (g.stage + 1) + "/3　" : ""}
      {story.active ? chapter!.title : titles[r]}
      <br />
      {g.done
        ? "錠に、到着時刻を合わせよう。"
        : g.got
          ? "車掌の伝言を読み解こう。"
          : "次は、12月32日。座席に何かある。"}
    </>
  );
  return (
    <main
      onClickCapture={(e) => {
        if (g.sound && (e.target as HTMLElement).closest("button")) ping();
      }}
    >
      <div
        className="world"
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
        {!dawn ? (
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
            {!g.open && (
              <>
                <button className="spot left-[25%] top-[65%]" onClick={pick}>
                  {item}
                </button>
                <button
                  className="spot left-[48%] top-[45%]"
                  onClick={puzzle}
                >
                  車掌の伝言
                </button>
                <button className="spot left-[86%] top-[55%]" onClick={door}>
                  扉の錠
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="day" />
        )}
      </div>
      <header className="flex items-center justify-between">
        <div>
          <h1>年越し終電</h1>
          <small>
            {dawn ? "2027.01.01" : "2026.12.32"}　／　第 {g.n} 便
          </small>
        </div>
        <div className="flex gap-2">
          <button onClick={() => go("map")}>路線図</button>
          {!g.open && <button onClick={() => go("help")}>ヒント</button>}
          <button onClick={() => go("menu")}>乗車帳</button>
        </div>
      </header>
      <footer>
        {volatile && <div>この端末には保存できません</div>}
        <div className="caption">{caption}</div>
        <nav>
          {g.open ? (
            <button
              className="gold"
              onClick={() =>
                go(
                  story.active && story.at < FINALE
                    ? "epilogue"
                    : g.end >= 0
                      ? "ending"
                      : "choice",
                )
              }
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
          if (!busy && !["next", "prologue"].includes(view)) close();
        }}
      >
        {!(
          ["prologue", "chapter", "epilogue", "map"].includes(view) ||
          (view === "ending" && finale)
        ) && (
          <small className="where">
            第 {g.n} 便{story.active ? "　・　" + chapterLabel(story.at) : ""}
          </small>
        )}
        {view === "prologue" && (
          <Prologue
            busy={busy}
            onStart={(p) => begin(0, { pref: p, force: true })}
          />
        )}
        {view === "chapter" && story.active && (
          <ChapterIntro
            story={story}
            flight={g.n}
            pref={profile.pref}
            pace={pace}
            onBoard={close}
          />
        )}
        {view === "map" && (
          <RouteMap
            story={story}
            busy={busy}
            playing={progress}
            tuneLabel={tuneLabel}
            onBoard={(i) => begin(i)}
            onResume={close}
            onTune={() => sub("tune")}
            onReset={() => {
              if (
                !confirm(
                  "解いた駅と選択を最初に戻します。見つけた結末と解き方の記録は残ります。乗り直しますか？",
                )
              )
                return;
              setStory((s) => ({ ...freshStory(), seen: s.seen }));
              go("prologue");
            }}
          />
        )}
        {view === "menu" && (
          <Menu
            n={g.n}
            busy={busy}
            sound={g.sound}
            tuneLabel={tuneLabel}
            records={
              "欠片 " +
              story.cleared.filter((i) => i < FINALE).length +
              "/6・結末 " +
              (story.seen.length + g.book.length) +
              "/14"
            }
            onRide={ride}
            onRandom={(i) => ride(Math.floor(Math.random() * 675) * 3 + i + 1)}
            onAlbum={() => sub("album")}
            onTune={() => sub("tune")}
            onSound={() => {
              if (!g.sound) ping();
              save({ ...g, sound: !g.sound });
            }}
          >
            {online && (
              <fieldset disabled={busy}>
                <legend>オンライン</legend>
                <p className="note">
                  匿名保存はこのブラウザの認証が必要です。
                </p>
                <nav>
                  <button onClick={() => sync(false)}>クラウド保存</button>
                  <button onClick={() => sync(true)}>復元</button>
                </nav>
                {aiAvailable && (
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={ai}
                      onChange={(e) => toggle(e.target.checked)}
                    />{" "}
                    小鳥のAI（Adaption）
                    <br />
                    <small>
                      匿名認証を使い、ヒントの焦点・次の便の難しさ・車掌の一言を選ぶために、誤答の種類、回数区分、解き方の区分（速さ・ヒント・やり直し）、旅のしかたを送ります。入力した答えや正解、セーブ内容は送りません。
                    </small>
                  </label>
                )}
              </fieldset>
            )}
            <p role="status">{note}</p>
          </Menu>
        )}
        {view === "tune" && (
          <Tune
            profile={profile}
            playing={story.active && !g.open}
            onMode={(v) =>
              setProfile((p) => ({
                ...p,
                mode: v,
                tier: v >= 0 && !story.active ? (v as Tier) : p.tier,
              }))
            }
            onPref={(pref) => setProfile((p) => ({ ...p, pref }))}
            onForget={() => {
              if (!confirm("解き方の記録を消して、最初の状態に戻しますか？"))
                return;
              setProfile((p) => ({
                ...freshProfile(),
                pref: p.pref,
                mode: p.mode,
              }));
            }}
          />
        )}
        {view === "album" && (
          <Album book={g.book} seen={story.seen} cleared={story.cleared} />
        )}
        {view === "pick" && (
          <>
            <h2>{chapter ? chapter.title : titles[r]}</h2>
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
            <p>
              {chapter
                ? chapter.found[finale ? g.stage : 0]
                : memories[m.c][r]}
            </p>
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
            tier={tier}
            ai={ai}
            pass={(s) => {
              solved(s);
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
              {chapter
                ? chapter.reveal[finale ? g.stage : 0]
                : [
                    "「ごめん。会いたかった。」差出人は、一年前の私だった。",
                    "針が動いた。父が迎えに来るはずだった夜の音がする。",
                    "切符は二人分。車掌もずっと、家に帰れずにいた。",
                  ][r]}
            </p>
            <button className="gold" onClick={door}>
              扉の錠へ
            </button>
          </>
        )}
        {view === "lock" && (
          <Lock
            m={m}
            tier={tier}
            ai={ai}
            pass={pass}
            values={digits}
            set={set}
          />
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
        {view === "epilogue" && story.active && story.at < FINALE && (
          <Epilogue
            story={story}
            landing={landing}
            busy={busy}
            onPick={land}
            onNext={() => begin(story.at + 1, { force: true })}
            onMap={() => go("map")}
          />
        )}
        {view === "choice" && (
          <>
            <h2>元日駅で、何を残す？</h2>
            {opts[route(g)].map((t, i) => (
              <button key={t} onClick={() => decide(i === 0 ? 0 : 1)}>
                {t}
              </button>
            ))}
          </>
        )}
        {view === "ending" &&
          g.end >= 0 &&
          (finale ? (
            <StoryEnding
              story={story}
              end={g.end}
              onRetry={() => go("choice")}
              onMap={() => go("map")}
              onMenu={() => go("menu")}
            />
          ) : (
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
          ))}
        {(view === "tune" || view === "album") && (
          <button onClick={() => go(back === view ? "menu" : back)}>
            {back === "map" ? "路線図に戻る" : "乗車帳に戻る"}
          </button>
        )}
        {!["next", "prologue"].includes(view) && (
          <button disabled={busy} onClick={close}>
            {view === "menu" || view === "map" ? "戻る" : "車内に戻る"}
          </button>
        )}
      </dialog>
    </main>
  );
}
