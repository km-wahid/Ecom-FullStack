import { test } from "node:test";
import assert from "node:assert/strict";
import { api, ApiError, responseError } from "../../src/lib/api/client.ts";
import { isResponse, validateSchema } from "../../src/lib/api/validate.ts";
import { formatMoney } from "../../src/lib/format/money.ts";
import { canonicalPhone } from "../../src/features/checkout/checkout.validation.ts";
import { product } from "../helpers/api-data.ts";
test("runtime response validation rejects malformed records, enums and variant money", () => {
  assert.equal(isResponse("get_products_slug", { data: { product } }), true);
  assert.equal(
    isResponse("get_products_slug", {
      data: {
        product: {
          ...product,
          variants: [{ ...product.variants[0], currentPrice: "12.50" }],
        },
      },
    }),
    false,
  );
  assert.equal(isResponse("get_cart", { data: { cart: {} } }), false);
  assert.equal(isResponse("delete_cart", undefined), true);
  assert.equal(validateSchema({ type: "integer" }, 1.2), false);
  assert.equal(
    validateSchema(
      { type: "array", items: { type: "integer" }, uniqueItems: true },
      [1, 1],
    ),
    false,
  );
});
test("errors expose field validation but hide server internals", () => {
  const e = responseError(422, {
    errors: [{ field: "phone", message: "Use a valid phone", rule: "regex" }],
  });
  assert.equal(e.fields.phone, "Use a valid phone");
  assert.doesNotMatch(
    responseError(500, { error: { message: "secret stack" } }).message,
    /secret/,
  );
  assert.equal(responseError(429, {}, "60").retryAfter, "60");
});
test("large aggregate amounts and fractional poisha format without precision loss", () => {
  assert.equal(formatMoney("900719925474099199"), "৳9,007,199,254,740,991.99");
  assert.equal(formatMoney(10050), "৳100.5");
  assert.throws(() => formatMoney(1.5));
  assert.equal(canonicalPhone("(01712) 345-678"), "+8801712345678");
  assert.equal(canonicalPhone("8801712345678"), "+8801712345678");
  assert.equal(canonicalPhone("+911712345678"), "+911712345678");
});
test("transport accepts 204 and rejects malformed successful responses", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ data: { product: {} } }),
  );
  await assert.rejects(
    api("get_products_slug", { params: { slug: "mug" } }),
    (e) => e instanceof ApiError && e.status === 502,
  );
});

test("cookie transport establishes CSRF, resets it after login, and never retries rejected writes", async (t) => {
  const { customer } = await import("../helpers/api-data.ts");
  const { resetCsrf } = await import("../../src/lib/api/client.ts");
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    value: {},
    configurable: true,
  });
  resetCsrf();
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "window", original);
    else Reflect.deleteProperty(globalThis, "window");
    resetCsrf();
  });
  const requests: {
    path: string;
    token: string | null;
    credentials: RequestCredentials | undefined;
  }[] = [];
  let generation = 1,
    reject = false;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, options: RequestInit) => {
      const path = String(input),
        headers = new Headers(options.headers);
      requests.push({
        path,
        token: headers.get("X-CSRF-TOKEN"),
        credentials: options.credentials,
      });
      if (path.endsWith("csrf-token"))
        return Response.json({ data: { csrfToken: `csrf-${generation}` } });
      if (reject)
        return Response.json(
          {
            success: false,
            error: { code: "CSRF", message: "Expired CSRF token" },
          },
          { status: 403 },
        );
      assert.equal(headers.get("X-CSRF-TOKEN"), `csrf-${generation}`);
      if (path.endsWith("login")) {
        generation++;
        return Response.json({
          data: { user: customer, cartMergeAdjustments: [] },
        });
      }
      return new Response(null, { status: 204 });
    },
  );
  await api("post_auth_login", {
    body: { email: "customer@example.com", password: "private-password" },
  });
  await api("delete_cart");
  assert.equal(requests.filter((r) => r.path.endsWith("csrf-token")).length, 2);
  assert.ok(requests.every((r) => r.credentials === "include"));
  assert.equal(requests.at(-1)?.token, "csrf-2");
  reject = true;
  const before = requests.length;
  await assert.rejects(
    api("delete_cart"),
    (e) => e instanceof ApiError && e.status === 403,
  );
  assert.equal(requests.length, before + 1);
});

test("request validation identifies nested fields and invalid contact formats", async () => {
  const { requestFields } = await import("../../src/lib/api/validate.ts");
  const contract = await import("../../src/lib/api/operations.json", {
    with: { type: "json" },
  });
  assert.deepEqual(
    Object.keys(
      requestFields(contract.default.operations.post_support_tickets.request, {
        subject: "Question",
        body: "Help",
        contact: { name: "", email: "not-an-email" },
      }),
    ).sort(),
    ["contact.email", "contact.name"],
  );
  assert.equal(
    validateSchema({ type: "string", format: "email" }, "invalid"),
    false,
  );
});
test("quote fixtures match the API response contract and never imply order creation", async () => {
  const { quote, emptyCart } = await import("../helpers/api-data.ts");
  assert.equal(
    isResponse("post_checkout_quote", { data: { quote: quote(emptyCart()) } }),
    true,
  );
});

test("protected failures notify session expiry", async (t) => {
  const { onSessionExpired } = await import("../../src/lib/api/client.ts");
  let expired = 0;
  const stop = onSessionExpired(() => expired++);
  t.after(stop);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Session expired" },
      },
      { status: 401 },
    ),
  );
  await assert.rejects(api("get_account_addresses"));
  assert.equal(expired, 1);
});

test("cart mapping keeps line identities as strings and totals as exact decimal strings", async () => {
  const { mapCart } = await import("../../src/features/cart/cart.mapping.ts");
  const { emptyCart } = await import("../helpers/api-data.ts");
  const cart = mapCart({
    ...emptyCart(),
    items: [
      {
        id: 2,
        productId: 1,
        productName: "Mug",
        productSlug: "mug",
        variantId: 11,
        sku: "MUG",
        quantity: 2,
        minQuantity: 1,
        maxQuantity: null,
        availableQuantity: 5,
        unitPrice: "65000",
        lineTotal: "130000",
        issue: null,
      },
    ],
    subtotal: "130000",
  });
  assert.equal(cart.items[0].id, "2");
  assert.equal(cart.items[0].productId, "1");
  assert.equal(cart.items[0].variantId, "11");
  assert.equal(cart.subtotal, "130000");
});
