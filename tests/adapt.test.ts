import { test } from "node:test";
import assert from "node:assert/strict";
import { mission, solve } from "../web/game";
import {
  buckets,
  freshProfile,
  nearby,
  reason,
  record,
  runBuckets,
  score,
  suggest,
  validateProfile,
  voiceFor,
  type Profile,
} from "../web/adapt";
import {
  answerLine,
  classify,
  hintIds,
  hintLines,
  kindOf,
  localHint,
  mistakeIds,
} from "../web/hints";

const quick = { kind: "lock" as const, ms: 15000, misses: 0, hints: 0 };
const slow = { kind: "lock" as const, ms: 300000, misses: 5, hints: 3 };

test("速く正確に解く人は手強く、時間とヒントを使う人はやさしくなる（1段階ずつ）", () => {
  assert.equal(score(quick), 1);
  assert.equal(score(slow), 0);
  let p: Profile = { ...freshProfile(), tier: 1 };
  for (let i = 0; i < 4; i++) p = record(p, quick);
  assert.equal(suggest(p), 2);
  let q: Profile = { ...freshProfile(), tier: 2 };
  for (let i = 0; i < 4; i++) q = record(q, slow);
  assert.equal(suggest(q), 1, "一度に2段階は下げない");
  assert.equal(suggest({ ...q, tier: 1 }), 0);
  assert.deepEqual(buckets(q), {
    speed: "slow",
    hints: "many",
    misses: "many",
    pref: "unset",
  });
});

test("旅のしかたと手動設定を優先する", () => {
  const first = freshProfile();
  assert.equal(suggest({ ...first, pref: "puzzle" }), 1);
  assert.equal(suggest({ ...first, pref: "relax" }), 0);
  let p: Profile = { ...first, pref: "relax", tier: 1 };
  for (let i = 0; i < 6; i++) p = record(p, quick);
  assert.equal(suggest(p), 1, "気楽に進む人には手強い便を出さない");
  assert.equal(suggest({ ...p, mode: 2 }), 2);
  assert.deepEqual(nearby(0), [0, 1]);
  assert.match(reason(1, 2, "local"), /減らします/);
  assert.match(reason(1, 0, "ai"), /増やします/);
});

test("解き方の記録を検査する", () => {
  assert.deepEqual(validateProfile(record(freshProfile(), quick)).runs, 1);
  for (const bad of [
    { pref: "admin" },
    { mode: 3 },
    { tier: 5 },
    { skill: 2 },
    { pace: Number.NaN },
    { runs: 1.5 },
    { v: 2 },
  ])
    assert.throws(() => validateProfile({ ...freshProfile(), ...bad }), JSON.stringify(bad));
});

test("車掌の一言は章の解き方で変わる", () => {
  const none = { ms: 60000, misses: 0, hints: 0, n: 2 };
  assert.equal(voiceFor(runBuckets(none, "unset")), "swift");
  assert.equal(voiceFor(runBuckets({ ...none, hints: 4 }, "unset")), "helped");
  assert.equal(voiceFor(runBuckets({ ...none, misses: 8, hints: 1 }, "unset")), "persist");
});

test("誤答を分類し、その種類に合うヒントを選ぶ（全便）", () => {
  for (let n = 1; n <= 2025; n += 7) {
    const m = mission(n),
      kind = kindOf(m.r);
    const wrong = {
      letter: [String(m.c + 1) + String(m.b + 1), "swapped"],
      clock: [String(m.from + m.c + 1), "bells"],
      ticket: [m.order.join("") + (m.c + 1), "forward"],
    }[kind as "letter" | "clock" | "ticket"];
    if (kind !== "letter" || m.b !== m.c) {
      assert(!solve(m, wrong[0]));
      assert.equal(classify(kind, m, wrong[0]), wrong[1], n + " " + kind);
    }
    assert(mistakeIds[kind].includes(classify(kind, m, "x") as never));
    for (const id of hintIds[kind]) {
      const lines = hintLines(kind, id, m);
      assert.equal(lines.length, 2);
      assert(lines.every((l) => l.length > 0 && !l.includes("undefined")));
    }
    assert(!answerLine(kind, m).includes("undefined"));
  }
  const m = mission(1);
  assert.equal(classify("lock", m, "2359"), "departure");
  assert.equal(classify("lock", m, "2360"), "carry");
  assert.equal(localHint("lock", "carry", 1, "none"), "rollover");
  assert.equal(localHint("lock", "carry", 1, "rollover"), "duration");
  assert.equal(localHint("lock", "carry", 2, "rollover"), "rollover");
});
