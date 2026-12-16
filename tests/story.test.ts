import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, mission, unlock, validate } from "../web/game";
import {
  arrive,
  board,
  chapters,
  conclude,
  consistent,
  FINALE,
  flightFor,
  freshStory,
  log,
  tally,
  validateStory,
  type Tier,
} from "../web/story";

test("各章の3便は同じ物語・同じ人物で、難しさの順に手強くなる", () => {
  const people = new Set<string>();
  chapters.slice(0, FINALE).forEach((c, i) => {
    const ms = ([0, 1, 2] as Tier[]).map((t) => mission(flightFor(i, t)));
    assert.equal(new Set(ms.map((m) => m.r)).size, 1, c.station);
    assert.equal(new Set(ms.map((m) => m.who)).size, 1, c.station);
    people.add(ms[0].who);
    // やさしい：日付をまたがない。ふつう・手強い：0時をまたぐ
    assert(ms[0].code.startsWith("23"), c.station + " easy " + ms[0].code);
    assert(ms[1].code.startsWith("00"), c.station + " normal " + ms[1].code);
    assert(ms[2].code.startsWith("00"), c.station + " hard " + ms[2].code);
    assert(ms[2].wait > ms[1].wait, c.station + " wait");
    assert(ms[2].wait >= 14, c.station + " hard wait");
    if (ms[0].r === 1)
      assert(
        ms[0].target < ms[1].target && ms[1].target < ms[2].target,
        c.station + " clock",
      );
    // 章の文章と謎の人物が一致する
    assert(c.found[0].includes(ms[0].who) || c.intro.join().includes(ms[0].who), c.station);
  });
  assert.equal(people.size, FINALE);
  assert.deepEqual([...chapters[FINALE].flights], [2026, 2026, 2026]);
  // 物語の謎は 手紙・時計・切符 を2巡する
  assert.deepEqual(
    chapters.slice(0, FINALE).map((_, i) => mission(flightFor(i, 1)).r),
    [0, 1, 2, 0, 1, 2],
  );
});

test("章を順に進め、選択の傾向で6通りの結末に分かれる", () => {
  const ids = new Set<number>();
  for (const picks of [
    [0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0, 1],
  ])
    for (const last of [0, 1] as const) {
      let s = freshStory();
      assert.equal(board(s, 1, 1), s, "未解放の章には乗れない");
      for (let ch = 0; ch < FINALE; ch++) {
        s = board(s, ch, 1);
        s = log(s, { ms: 30000, misses: 0, hints: 0 });
        s = arrive(s, picks[ch] as 0 | 1);
        s = validateStory(JSON.parse(JSON.stringify(s)));
        assert.equal(s.ch, ch + 1);
      }
      s = board(s, FINALE, 2);
      s = log(s, { ms: 30000, misses: 0, hints: 0 });
      s = conclude(s, last);
      ids.add(s.seen[0]);
      assert.equal(s.cleared.length, chapters.length);
      assert(s.marks.every((x) => x === 1), "ヒントなしなら満点の検札");
      assert.equal(tally(s), picks[0] === picks[1] ? (picks[0] === 0 ? 0 : 1) : 2);
    }
  assert.equal(ids.size, 6);
});

test("物語の保存データを検査し、便と食い違えば物語から外す", () => {
  const s = board({ ...freshStory(), ch: 2 }, 2, 0);
  assert.equal(consistent(s, flightFor(2, 0)).active, true);
  assert.equal(consistent(s, 1).active, false);
  for (const bad of [
    { ch: 7 },
    { at: 3 },
    { picks: [0] },
    { tiers: [3, -1, -1, -1, -1, -1, -1] },
    { cleared: [5] },
    { seen: [6] },
    { run: { ms: -1, misses: 0, hints: 0, n: 0 } },
    { v: 2 },
  ])
    assert.throws(() => validateStory({ ...freshStory(), ...bad }), JSON.stringify(bad));
});

test("終章は特別便の3区間を順に解錠して元日に着く", () => {
  let g = fresh(2026);
  for (let j = 0; j < 3; j++) {
    const m = mission(2026, j);
    g = validate(unlock({ ...g, got: true, done: true }, m.code));
  }
  assert(g.open);
});
