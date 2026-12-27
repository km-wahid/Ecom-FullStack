import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addCartLine,
  parseCart,
  parseIds,
  reconcileCart,
} from "../../src/features/cart/cart.utils.ts";
import { products } from "../../src/features/catalog/catalog.fixtures.ts";
import {
  emptyDetails,
  normalizePhone,
  parseCheckout,
  validateCheckout,
} from "../../src/features/checkout/checkout.validation.ts";
import { formatMoney } from "../../src/lib/format/money.ts";

test("cart merges matching variants only and enforces the limit", () => {
  const first = { productId: "p-mug", variantId: "mug-sand", quantity: 2 };
  let cart = addCartLine([], first, 6);
  cart = addCartLine(cart, first, 6);
  assert.equal(cart[0].quantity, 4);
  cart = addCartLine(cart, { ...first, variantId: "mug-chalk" }, 5);
  assert.equal(cart.length, 2);
  assert.equal(addCartLine(cart, { ...first, quantity: 99 }, 6)[0].quantity, 6);
  assert.deepEqual(addCartLine([], first, 0), []);
});

test("malformed saved state is ignored and duplicate lines normalized", () => {
  assert.deepEqual(parseCart(null), []);
  assert.deepEqual(
    parseCart([
      null,
      {},
      { productId: "x", variantId: "y", quantity: -1 },
      { productId: "x", variantId: "y", quantity: "2" },
    ]),
    [],
  );
  assert.deepEqual(
    parseCart([
      { productId: "x", variantId: "y", quantity: 1 },
      { productId: "x", variantId: "y", quantity: 2 },
    ]),
    [{ productId: "x", variantId: "y", quantity: 3 }],
  );
  assert.deepEqual(parseIds(["x", "x", 2, null, "y"]), ["x", "y"]);
});

test("known demo stock is reconciled while missing products remain removable", () => {
  const result = reconcileCart(
    [
      { productId: "p-mug", variantId: "mug-sand", quantity: 99 },
      { productId: "removed", variantId: "old", quantity: 1 },
    ],
    products,
  );
  assert.equal(result[0].quantity, 6);
  assert.equal(result[1].productId, "removed");
});

test("Bangladesh phone validation accepts documented prefixes and formatting", () => {
  const valid = {
    name: "Sample Customer",
    phone: "+880 1712-345678",
    email: "",
    district: "Dhaka",
    address: "House 12, Road 3, Dhanmondi",
    instructions: "",
  };
  for (const phone of [
    "01712345678",
    "+8801712345678",
    "8801712345678",
    "01712 345678",
    "(01712) 345-678",
  ])
    assert.deepEqual(validateCheckout({ ...valid, phone }), {});
  for (const phone of [
    "01212345678",
    "1712345678",
    "+911712345678",
    "0171234567",
    "01712abc5678",
  ])
    assert.ok(validateCheckout({ ...valid, phone }).phone);
  assert.equal(normalizePhone("+880 1712-345678"), "+8801712345678");
  assert.ok(validateCheckout({ ...valid, email: "invalid" }).email);
  assert.ok(validateCheckout(emptyDetails).address);
  assert.deepEqual(parseCheckout({ name: "Sample", phone: 12 }), {
    ...emptyDetails,
    name: "Sample",
  });
});

test("BDT formatting keeps poisha precision for display", () => {
  assert.equal(formatMoney(65000), "৳650");
  assert.equal(formatMoney(10050), "৳100.5");
});
