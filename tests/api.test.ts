import { test } from "node:test";
import assert from "node:assert/strict";
import { respond } from "../api/hint";
test("匿名認証、送信項目、上限、モデル出力を検査", async () => {
  process.env.ADAPTION_API_KEY = "fixture";
  process.env.ADAPTION_MODEL = "fixture";
  const payload = {
    level: 1,
    mistake: "other",
    previous: "duration",
    attempts: "one",
  };
  async function run(
    body: unknown = payload,
    token = "test-token",
    take = true,
    id = "reading",
  ) {
    return respond(
      new Request("https://local.test/api/hint", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + token,
        },
        body: JSON.stringify(body),
      }),
      async () => take,
      async () =>
        Response.json({
          status: "completed",
          output: [{ content: [{ type: "output_text", text: id }] }],
        }),
    );
  }
  assert.equal((await run(payload, "")).status, 401);
  assert.equal((await run({ ...payload, code: "1234" })).status, 400);
  assert.equal((await run("x".repeat(1100))).status, 413);
  assert.equal((await run(payload, undefined, false)).status, 429);
  for (const id of ["duration", "0000", "<b>"])
    assert.equal((await run(payload, undefined, true, id)).status, 503);
  assert.deepEqual(await (await run()).json(), {
    source: "adaption",
    hintId: "reading",
  });
  delete process.env.ADAPTION_API_KEY;
  assert.equal((await run()).status, 503);
});
