import { useState } from "react";
import {
  chapters,
  coda,
  endingTitle,
  FINALE,
  prologue,
  tally,
  tallyLines,
  tierGreetings,
  tierNames,
  type Story,
  type Tier,
} from "../story";
import { prefNames, prefs, voices, type Pref, type Source, type VoiceId } from "../adapt";
import { endings, winners } from "../game";

export const chapterLabel = (i: number) =>
  i === FINALE ? "終章" : "第" + (i + 1) + "章";
const plateNo = (i: number) =>
  i === FINALE ? "終" : String(i + 1).padStart(2, "0");

function Plate({ i }: { i: number }) {
  const c = chapters[i];
  return (
    <div className="plate">
      <span className="no" aria-hidden="true">
        {plateNo(i)}
      </span>
      <small>
        {chapterLabel(i)}　{c.station}駅
      </small>
      <h2>{c.title}</h2>
    </div>
  );
}

export function Prologue({
  busy,
  onStart,
}: {
  busy: boolean;
  onStart: (p: Pref) => void;
}) {
  return (
    <>
      <div className="plate">
        <span className="no" aria-hidden="true">
          32
        </span>
        <small>12月32日線　序章</small>
        <h2>年越し終電</h2>
      </div>
      <div className="narration">
        {prologue.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      <h3>どんな旅にしますか？</h3>
      <p className="note">
        選んだ旅のしかたと解き方に合わせて、便の難しさ・手がかり・語りの量を変えます。あとで乗車帳から変えられます。
      </p>
      <div className="choices">
        {prefs
          .filter((p) => p !== "unset")
          .map((p) => (
            <button key={p} disabled={busy} onClick={() => onStart(p)}>
              {prefNames[p]}
            </button>
          ))}
      </div>
      <button className="gold" disabled={busy} onClick={() => onStart("unset")}>
        {busy ? "車掌が時刻表を組んでいます…" : "おまかせで乗る"}
      </button>
    </>
  );
}

export type Pace = { tier: Tier; reason: string; source: Source };

export function ChapterIntro({
  story,
  flight,
  pref,
  pace,
  onBoard,
}: {
  story: Story;
  flight: number;
  pref: Pref;
  pace: Pace | null;
  onBoard: () => void;
}) {
  const c = chapters[story.at],
    tier = (story.tiers[story.at] < 0 ? 1 : story.tiers[story.at]) as Tier;
  // 謎解きを重視する人には語りを短く、物語を重視する人には車掌の話まで出す
  const [more, setMore] = useState(pref !== "puzzle"),
    [aside, setAside] = useState(pref === "story");
  return (
    <>
      <Plate i={story.at} />
      <div className="narration">
        {(more ? c.intro : c.intro.slice(0, 1)).map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
      {!more && (
        <button className="link" onClick={() => setMore(true)}>
          情景をもっと読む
        </button>
      )}
      <p className="talk">{c.talk}</p>
      {aside ? (
        <p className="talk">{c.aside}</p>
      ) : (
        <button className="link" onClick={() => setAside(true)}>
          車掌と話す
        </button>
      )}
      <div className="ticket">
        <div>
          <small>今夜の便</small>
          <b>第 {flight} 便</b>
        </div>
        <div>
          <small>難しさ</small>
          <b>{tierNames[tier]}</b>
          <Meter tier={tier} />
        </div>
        {pace && (
          <p>
            {pace.source === "ai" && <span className="ai">小鳥のAI（Adaption）の見立て</span>}
            {pace.reason}
          </p>
        )}
      </div>
      <p className="talk">{tierGreetings[tier]}</p>
      <button className="gold" onClick={onBoard}>
        車内を調べる
      </button>
    </>
  );
}

export function Meter({ tier }: { tier: Tier }) {
  return (
    <span className="meter" role="img" aria-label={"難しさ " + tierNames[tier]}>
      {[0, 1, 2].map((t) => (
        <i key={t} className={t <= tier ? "on" : ""} />
      ))}
    </span>
  );
}

export type Landing = { pick: 0 | 1; voice: VoiceId | null; source: Source };

export function Epilogue({
  story,
  landing,
  busy,
  onPick,
  onNext,
  onMap,
}: {
  story: Story;
  landing: Landing | null;
  busy: boolean;
  onPick: (i: 0 | 1) => void;
  onNext: () => void;
  onMap: () => void;
}) {
  const c = chapters[story.at],
    found = story.cleared.filter((i) => i < FINALE).length;
  return (
    <>
      <Plate i={story.at} />
      <p className="narration">{c.epilogue}</p>
      {!landing ? (
        <>
          <h3>{c.station}駅で、どうする？</h3>
          <div className="choices">
            {c.choices.map((t, i) => (
              <button
                key={t}
                disabled={busy}
                onClick={() => onPick(i as 0 | 1)}
              >
                {t}
              </button>
            ))}
          </div>
          {busy && <p role="status">車掌が見送りの言葉を探しています…</p>}
        </>
      ) : (
        <>
          <p className="narration">{c.results[landing.pick]}</p>
          <div className="paper fragment">
            <small>
              記憶の欠片　{found} / {FINALE}
            </small>
            <b>{c.fragment[0]}</b>
            <span>{c.fragment[1]}</span>
            {story.marks[story.at] === 1 && (
              <em className="stamp">満点の検札</em>
            )}
          </div>
          {landing.voice && (
            <p className="talk">
              {landing.source === "ai" && (
                <span className="ai">小鳥のAI（Adaption）が選んだ言葉</span>
              )}
              {voices[landing.voice]}
            </p>
          )}
          <button className="gold" disabled={busy} onClick={onNext}>
            {busy
              ? "車掌が時刻表を組んでいます…"
              : story.at + 1 === FINALE
                ? "最後の便へ"
                : "次の駅へ"}
          </button>
          <button onClick={onMap}>路線図を見る</button>
        </>
      )}
    </>
  );
}

export function StoryEnding({
  story,
  end,
  onRetry,
  onMap,
  onMenu,
}: {
  story: Story;
  end: number;
  onRetry: () => void;
  onMap: () => void;
  onMenu: () => void;
}) {
  const t = tally(story),
    id = (end % 2) * 3 + t,
    extra = coda(story);
  return (
    <>
      <div className="plate">
        <span className="no" aria-hidden="true">
          元
        </span>
        <small>終章　元日駅　2027.01.01</small>
        <h2>{winners[3][end % 2]}</h2>
      </div>
      <div className="paper">
        物語の結末　{endingTitle(id)}
        <br />
        <small>
          見つけた結末 {story.seen.length} / 6
        </small>
      </div>
      <p className="narration">{endings[end]}</p>
      <p className="narration">{tallyLines[t]}</p>
      {extra && <p className="narration">{extra}</p>}
      <button className="gold" onClick={onMap}>
        路線図を見る
      </button>
      <button onClick={onRetry}>別の選択を試す</button>
      <button onClick={onMenu}>乗車帳</button>
    </>
  );
}
