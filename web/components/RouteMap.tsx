import { chapters, endingTitle, FINALE, tierNames, type Story } from "../story";

export function RouteMap({
  story,
  busy,
  playing,
  onBoard,
  onResume,
  onReset,
  onTune,
  tuneLabel,
}: {
  story: Story;
  busy: boolean;
  /** 乗車中の便に途中経過があるか */
  playing: boolean;
  onBoard: (i: number) => void;
  onResume: () => void;
  onReset: () => void;
  onTune: () => void;
  tuneLabel: string;
}) {
  const fragments = story.cleared.filter((i) => i < FINALE).length;
  return (
    <>
      <div className="plate">
        <span className="no" aria-hidden="true">
          線
        </span>
        <small>
          {story.cleared.length} / {chapters.length} 駅　・　記憶の欠片{" "}
          {fragments} / {FINALE}
        </small>
        <h2>12月32日線</h2>
      </div>
      <ol className="line">
        {chapters.map((c, i) => {
          const done = story.cleared.includes(i),
            open = i <= story.ch,
            here = story.active && story.at === i;
          return (
            <li key={c.station} className={done ? "done" : open ? "now" : "lock"}>
              <span className="no">
                {i === FINALE ? "終" : String(i + 1).padStart(2, "0")}
              </span>
              <span className="dot" aria-hidden="true" />
              <div>
                {open ? (
                  <button
                    className="station"
                    disabled={busy}
                    aria-current={here ? "step" : undefined}
                    onClick={() => (here && playing ? onResume() : onBoard(i))}
                  >
                    <b>{c.station}</b>
                    <small>{c.title}</small>
                  </button>
                ) : (
                  <span className="station">
                    <b>？？？</b>
                  </span>
                )}
                <small className="meta">
                  {[
                    here ? (playing ? "乗車中・続きから" : "乗車中") : "",
                    !here && open && !done ? "次の駅" : "",
                    story.tiers[i] >= 0 && done ? tierNames[story.tiers[i]] : "",
                    story.picks[i] >= 0 && i < FINALE
                      ? "「" + c.choices[story.picks[i]] + "」"
                      : "",
                    story.marks[i] === 1 ? "満点の検札" : "",
                  ]
                    .filter(Boolean)
                    .join("　")}
                </small>
              </div>
            </li>
          );
        })}
      </ol>
      {story.seen.length > 0 && (
        <p className="note">
          見つけた物語の結末：
          {story.seen.map(endingTitle).join("、")}
        </p>
      )}
      <p className="note">
        解いた駅はもう一度乗れます。選び直すと、終章の結末が変わります。
      </p>
      <button onClick={onTune}>旅の調子　{tuneLabel}</button>
      <button disabled={busy} onClick={onReset}>
        物語を最初から乗り直す
      </button>
    </>
  );
}
