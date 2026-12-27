import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSavedShopping } from "../../src/features/cart/shopping.store.ts";
import {
  parseCheckoutDraft,
  checkoutStore,
  clearCheckoutDraft,
} from "../../src/features/checkout/checkout.store.ts";
import { createBrowserStore } from "../../src/lib/browser-store.ts";
import { reviewFingerprint } from "../../src/features/checkout/checkout.review.ts";
import { mapCart } from "../../src/features/cart/cart.mapping.ts";
import { emptyCart, product } from "../helpers/api-data.ts";
test("saved shopping ignores demo IDs, untrusted values and oversized history", () => {
  assert.deepEqual(
    parseSavedShopping({
      wishlist: ["p-mug", "1", "1", 2, "0", "9999999999"],
      recent: null,
    }),
    { wishlist: ["1"], recent: [] },
  );
  assert.equal(
    parseSavedShopping({
      recent: Array.from({ length: 20 }, (_, i) => String(i + 1)),
    }).recent.length,
    8,
  );
  assert.deepEqual(parseSavedShopping(null), { wishlist: [], recent: [] });
  assert.equal(
    parseCheckoutDraft({
      divisionId: "999999999999999999",
      districtId: "22",
      areaId: "10",
      phone: 12,
    }).areaId,
    "",
  );
});
test("draft storage survives a new store instance and logout clears the in-memory snapshot", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window"),
    values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    value: {
      sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    },
    configurable: true,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
  });
  const initial = parseCheckoutDraft(null);
  checkoutStore.update(() => ({
    ...initial,
    name: "Sample Customer",
    phone: "01712345678",
    divisionId: "21",
    districtId: "22",
    areaId: "10",
  }));
  const restored = createBrowserStore(
    "chinashop-checkout-v2",
    initial,
    parseCheckoutDraft,
    "sessionStorage",
  );
  assert.equal(restored.getSnapshot().value.name, "Sample Customer");
  clearCheckoutDraft();
  assert.equal(checkoutStore.getSnapshot().value.name, "");
  assert.equal(restored.getSnapshot().storageAvailable, true);
  const unavailable = createBrowserStore("missing", 0, () => 0, "localStorage");
  assert.equal(unavailable.getSnapshot().storageAvailable, false);
  unavailable.update(() => 1);
  assert.equal(unavailable.getSnapshot().value, 1);
});
test("cart prices, delivery details and account changes invalidate review fingerprints", () => {
  const cart = mapCart(emptyCart()),
    draft = {
      ...parseCheckoutDraft(null),
      divisionId: "21",
      districtId: "22",
      areaId: "10",
    },
    base = reviewFingerprint(cart, draft, null);
  assert.notEqual(
    reviewFingerprint(
      {
        ...cart,
        items: [
          {
            id: "1",
            productId: "1",
            productName: product.name,
            productSlug: product.slug,
            variantId: "11",
            sku: "MUG",
            quantity: 1,
            minQuantity: 1,
            maxQuantity: 6,
            availableQuantity: 8,
            unitPrice: "65000",
            lineTotal: "65000",
            issue: null,
          },
        ],
      },
      draft,
      null,
    ),
    base,
  );
  assert.notEqual(
    reviewFingerprint(cart, { ...draft, address: "Another address" }, null),
    base,
  );
  const saved = { ...draft, areaId: "1" };
  assert.notEqual(
    reviewFingerprint(cart, saved, 1),
    reviewFingerprint(cart, saved, 2),
  );
});
