import type { ReactNode } from "react";
import { titles, winners } from "../game";
import { chapters, endingTitle, FINALE, tierNames, type Tier } from "../story";
import {
  bucketNames,
  buckets,
  prefNames,
  prefs,
  type Profile,
} from "../adapt";
import { Meter } from "./Scenes";

export function Menu({
  n,
  busy,
  sound,
  records,
  tuneLabel,
  onRide,
  onRandom,
  onAlbum,
  onTune,
  onSound,
  children,
}: {
  n: number;
  busy: boolean;
  sound: boolean;
  records: string;
  tuneLabel: string;
  onRide: (n: number) => void;
  onRandom: (route: number) => void;
  onAlbum: () => void;
  onTune: () => void;
  onSound: () => void;
  children?: ReactNode;
}) {
  return (
    <>
      <h2>乗車帳</h2>
      <fieldset disabled={busy}>
        <legend>自由便</legend>
        <p className="note">
          便番号を選ぶと、物語とは別の便に乗れます。乗り直すと途中の進行は戻ります。
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRide(Number(new FormData(e.currentTarget).get("n")));
          }}
        >
          <input
            name="n"
            aria-label="便番号"
            type="number"
            defaultValue={n}
            min={1}
            max={2026}
            required
          />{" "}
          号　<button className="gold">乗る</button>
        </form>
        <nav>
          {titles.map((t, i) => (
            <button key={t} onClick={() => onRandom(i)}>
              {t}
            </button>
          ))}
        </nav>
        <button onClick={() => onRide(2026)}>2026号　全員の忘れ物</button>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>記録と設定</legend>
        <button onClick={onTune}>旅の調子　{tuneLabel}</button>
        <button onClick={onAlbum}>記録　{records}</button>
        <button onClick={onSound}>音　{sound ? "オン" : "オフ"}</button>
      </fieldset>
      {children}
    </>
  );
}

export function Tune({
  profile,
  playing,
  onMode,
  onPref,
  onForget,
}: {
  profile: Profile;
  playing: boolean;
  onMode: (m: Profile["mode"]) => void;
  onPref: (p: Profile["pref"]) => void;
  onForget: () => void;
}) {
  const b = buckets(profile);
  return (
    <>
      <h2>旅の調子</h2>
      <p className="note">
        解き方と旅のしかたに合わせて、物語の便の難しさ、手がかりの量、ヒントの出し方、語りの長さを変えます。
      </p>
      <div className="ticket">
        <div>
          <small>いまの難しさ</small>
          <b>
            {tierNames[profile.tier]}
            {profile.mode < 0 ? "（自動）" : "（固定）"}
          </b>
          <Meter tier={profile.tier} />
        </div>
        <div>
          <small>解いた謎</small>
          <b>{profile.runs} 問</b>
        </div>
      </div>
      <h3>難しさ</h3>
      <div className="seg" role="group" aria-label="難しさ">
        {([-1, 0, 1, 2] as const).map((v) => (
          <button
            key={v}
            aria-pressed={profile.mode === v}
            onClick={() => onMode(v)}
          >
            {v < 0 ? "自動" : tierNames[v as Tier]}
          </button>
        ))}
      </div>
      {playing && (
        <p className="note">物語の便では、次の駅から反映します。</p>
      )}
      <h3>旅のしかた</h3>
      <div className="seg two" role="group" aria-label="旅のしかた">
        {prefs.map((p) => (
          <button
            key={p}
            aria-pressed={profile.pref === p}
            onClick={() => onPref(p)}
          >
            {prefNames[p]}
          </button>
        ))}
      </div>
      <h3>これまでの解き方</h3>
      <dl className="stats">
        <dt>速さ</dt>
        <dd>{bucketNames.speed[b.speed]}</dd>
        <dt>ヒント</dt>
        <dd>{bucketNames.hints[b.hints]}</dd>
        <dt>やり直し</dt>
        <dd>{bucketNames.misses[b.misses]}</dd>
      </dl>
      <p className="note">
        記録はこの端末だけに保存します。小鳥のAIをオンにしたときだけ、上の区分と旅のしかたを Adaption に送ります。
      </p>
      <button onClick={onForget}>解き方の記録を消す</button>
    </>
  );
}

export function Album({
  book,
  seen,
  cleared,
}: {
  book: number[];
  seen: number[];
  cleared: number[];
}) {
  return (
    <>
      <h2>記録</h2>
      <h3>
        記憶の欠片　{cleared.filter((i) => i < FINALE).length} / {FINALE}
      </h3>
      <ol className="frags">
        {chapters.slice(0, FINALE).map((c, i) => (
          <li key={c.station}>
            {cleared.includes(i) ? (
              <>
                <b>{c.fragment[0]}</b>
                <small>{c.fragment[1]}</small>
              </>
            ) : (
              <b>？？？</b>
            )}
          </li>
        ))}
      </ol>
      <h3>物語の結末　{seen.length} / 6</h3>
      <ul className="ends">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li key={i} className={seen.includes(i) ? "" : "unseen"}>
            {seen.includes(i) ? endingTitle(i) : "？？？"}
          </li>
        ))}
      </ul>
      <h3>自由便の結末　{book.length} / 8</h3>
      {winners.map((a, i) => (
        <p key={i}>
          {titles[i] || "2026号"}
          <br />
          <small>
            {a
              .map((v, j) => (book.includes(i * 2 + j) ? v : "？？？"))
              .join("　／　")}
          </small>
        </p>
      ))}
    </>
  );
}
