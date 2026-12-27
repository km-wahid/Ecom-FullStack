import { test } from "node:test";
import assert from "node:assert/strict";
import { retryAfterDeadline } from "../../src/lib/api/retry-after.ts";

test("rate-limit waits respect seconds and HTTP dates without inventing a delay", () => {
  const now = Date.parse("2026-10-22T00:00:00Z");
  assert.equal(retryAfterDeadline("120", now), now + 120000);
  assert.equal(retryAfterDeadline(" 2 ", now), now + 2000);
  assert.equal(
    retryAfterDeadline("Thu, 22 Oct 2026 00:02:00 GMT", now),
    now + 120000,
  );
  for (const value of [
    undefined,
    "",
    "nonsense",
    "-1",
    "1.5",
    "0",
    "999999999999999999999999999",
    "Wed, 21 Oct 2026 00:00:00 GMT",
  ])
    assert.equal(retryAfterDeadline(value, now), 0);
});
