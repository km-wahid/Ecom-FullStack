import { test } from "node:test";
import assert from "node:assert/strict";
import { analyticsPayload } from "../../src/lib/analytics/payload.ts";
import {
  safePage,
  type AnalyticsEvent,
} from "../../src/lib/analytics/events.ts";
import {
  analyticsEnabled,
  installTracking,
  track,
} from "../../src/lib/analytics/track.ts";
test("analytics maps poisha and quantity deltas without contacts or raw URLs", () => {
  const event: AnalyticsEvent = {
    name: "add_to_cart",
    items: [{ id: "1", name: "Mug", pricePoisha: 10050, quantity: 2 }],
  };
  assert.deepEqual(analyticsPayload(event), {
    currency: "BDT",
    items: [{ item_id: "1", item_name: "Mug", price: 100.5, quantity: 2 }],
  });
  assert.equal(
    safePage("/support/12345678-1234-4234-8234-123456789012"),
    "/support/ticket",
  );
  assert.equal(safePage("/search?q=personal@example.com"), "/information");
  assert.deepEqual(analyticsPayload({ name: "search", resultCount: 4 }), {
    result_count: 4,
  });
});
test("analytics stays disabled without explicit valid production configuration and never affects shopping", () => {
  assert.equal(analyticsEnabled, false);
  const events: AnalyticsEvent[] = [];
  const stop = installTracking((event) => events.push(event));
  track({ name: "begin_checkout", items: [] });
  assert.equal(events.length, 0);
  stop();
  const fail = installTracking(() => {
    throw new Error("Analytics unavailable");
  });
  assert.doesNotThrow(() => track({ name: "page_view", path: "/checkout" }));
  fail();
});
