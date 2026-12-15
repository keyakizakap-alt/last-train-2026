import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, mission, validate, solve, unlock, finish } from "../web/game";
test("全便の到着時刻、謎、特別便の連続解錠と8結末", () => {
  const routes = new Set(),
    ends = new Set();
  for (let n = 1; n <= 2026; n++) {
    let g = fresh(n);
    for (let j = 0; j < (n === 2026 ? 3 : 1); j++) {
      const m = mission(n, j);
      if (n < 2026) routes.add([m.r, m.a, m.b, m.c].join(","));
      const code = new Date((m.depart + m.wait) * 60000)
        .toISOString()
        .slice(11, 16)
        .replace(":", "");
      assert.equal(code, m.code);
      assert.equal(unlock(g, code), g);
      assert(!solve(m, "x"));
      assert(
        solve(
          m,
          [
            String(m.key),
            String(m.from + 5 * (m.b + 1) + m.c + 1),
            m.order.slice().reverse().join("") + (m.c + 1),
          ][m.r],
        ),
      );
      g = { ...g, got: true, done: true };
      assert.equal(unlock(g, "9999"), g);
      g = validate(unlock(g, code === "0000" ? "2400" : code));
      assert.equal(g.open, n !== 2026 || j === 2);
    }
    for (const i of [0, 1] as const) ends.add(validate(finish(g, i)).end);
  }
  assert.equal(routes.size, 2025);
  assert.equal(ends.size, 8);
});
test("不正な進行を拒否し重複を除外", () => {
  for (const bad of [
    { n: 0 },
    { n: 2027 },
    { stage: 1 },
    { done: true },
    { book: [8] },
    { end: 7 },
  ])
    assert.throws(() => validate({ ...fresh(), ...bad }));
  assert.deepEqual(validate(fresh(2026, [2, 2, 7])).book, [2, 7]);
});
