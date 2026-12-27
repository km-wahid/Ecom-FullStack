import { test } from "node:test";
import assert from "node:assert/strict";
import { api, onSessionExpired, resetCsrf } from "../../src/lib/api/client.ts";
import { isResponse, validateSchema } from "../../src/lib/api/validate.ts";
import contract from "../../src/lib/api/operations.json" with { type: "json" };
import {
  canUse,
  adminPage,
  validId,
} from "../../src/features/admin/permissions.ts";
import {
  moneyInput,
  variantInput,
  reordered,
  uploadFields,
} from "../../src/features/admin/inputs.ts";
import {
  adjustmentInput,
  parseAdjustmentState,
} from "../../src/features/admin/inventory.state.ts";
import { staff, adminProduct, movement } from "../helpers/admin-data.ts";

test("staff navigation uses effective permissions and denies inventory-only catalog access", () => {
  assert.equal(canUse(null, "get_admin_products"), false);
  assert.equal(canUse(staff, "get_admin_products"), true);
  assert.equal(canUse(staff, "post_admin_inventory_adjustments"), true);
  const inventory = { ...staff, permissions: ["inventory.adjust"] };
  assert.equal(canUse(inventory, "get_admin_products"), false);
  assert.equal(canUse(inventory, "post_admin_inventory_adjustments"), true);
  assert.equal(
    canUse(
      { ...staff, isSuperAdmin: true, permissions: [] },
      "get_admin_products",
    ),
    true,
  );
  const creator = {
    ...staff,
    permissions: ["product.create", "delivery_area.update"],
  };
  assert.equal(canUse(creator, "post_admin_products"), true);
  assert.equal(canUse(creator, "post_admin_categories"), false);
  assert.equal(canUse(creator, "delete_admin_products_id"), false);
  assert.equal(adminPage("bad"), 1);
  assert.equal(adminPage("-1"), 1);
  assert.equal(adminPage("2"), 2);
  assert.equal(validId("../products"), false);
  assert.equal(validId("2147483648"), false);
});
test("admin schemas accept complete private products and both login outcomes", () => {
  assert.equal(
    isResponse("get_admin_products_id", { data: { product: adminProduct } }),
    true,
  );
  assert.equal(
    isResponse("post_admin_auth_login", { data: { admin: staff } }),
    true,
  );
  assert.equal(
    isResponse("post_admin_auth_login", { data: { mfaRequired: true } }),
    true,
  );
  assert.equal(
    isResponse("get_admin_account_profile", { data: { user: staff } }),
    false,
  );
  assert.equal(
    isResponse("post_admin_inventory_adjustments", { data: { movement } }),
    true,
  );
  assert.equal(
    validateSchema(contract.operations.post_admin_products.request, {
      name: "Mug",
      slug: "mug",
      categoryId: 1,
      variants: [],
    }),
    false,
  );
});
test("money and variant inputs preserve exact poisha and do not permit stock overrides", () => {
  assert.equal(moneyInput("123.45", "price"), "12345");
  assert.equal(moneyInput("90071992547409.91", "price"), "9007199254740991");
  assert.throws(() => moneyInput("90071992547409.92", "price"));
  assert.throws(() => moneyInput("-1", "price"));
  assert.throws(() => moneyInput("1.234", "price"));
  const form = new FormData();
  for (const [k, v] of Object.entries({
    sku: "MUG-NEW",
    price: "123.45",
    minPurchaseQty: "2",
    maxPurchaseQty: "5",
    lowStockThreshold: "1",
    isActive: "on",
    stockQty: "9999",
    costPrice: "90",
    salePrice: "100",
    saleStartsAt: "2026-10-21T12:00",
    saleEndsAt: "2026-10-22T12:00",
  }))
    form.set(k, v);
  const body = variantInput(form);
  assert.equal(body.price, "12345");
  assert.equal(body.costPrice, "9000");
  assert.equal(body.salePrice, "10000");
  assert.equal(body.minPurchaseQty, 2);
  assert.equal("stockQty" in body, false);
  assert.ok(body.saleStartsAt?.endsWith("Z"));
  assert.equal(
    validateSchema(
      contract.operations.post_admin_products_id_variants.request,
      body,
    ),
    true,
  );
});
test("reordering always submits a complete, non-mutated image/value list", () => {
  const ids = [11, 12, 13];
  assert.deepEqual(reordered(ids, 1, -1), [12, 11, 13]);
  assert.deepEqual(reordered(ids, 0, -1), ids);
  assert.deepEqual(reordered(ids, 2, 1), ids);
  assert.deepEqual(ids, [11, 12, 13]);
});
test("inventory retries restore the exact payload and operation key", () => {
  const attempt = adjustmentInput(
    "11",
    "-3",
    "  Damaged stock  ",
    movement.operationKey,
  );
  assert.equal(attempt.note, "Damaged stock");
  assert.deepEqual(
    parseAdjustmentState(
      JSON.parse(JSON.stringify({ attempt, invalid: false })),
    ),
    { attempt, invalid: false },
  );
  assert.throws(() =>
    adjustmentInput("11", "0", "Note", movement.operationKey),
  );
  assert.throws(() =>
    adjustmentInput("11", "1.5", "Note", movement.operationKey),
  );
  assert.throws(() => adjustmentInput("0", "1", "Note", movement.operationKey));
  assert.throws(() => adjustmentInput("11", "1", "", movement.operationKey));
  assert.equal(
    parseAdjustmentState({ attempt: { ...attempt, operationKey: "bad" } })
      .invalid,
    true,
  );
  assert.equal(
    parseAdjustmentState({ attempt: { ...attempt, changeQty: "3" } }).invalid,
    true,
  );
  assert.deepEqual(parseAdjustmentState(null), {
    attempt: null,
    invalid: false,
  });
});
test("upload preparation validates files and retains native multipart data", () => {
  const form = new FormData();
  form.set("image", new File(["sample"], "mug.webp", { type: "image/webp" }));
  form.set("altText", "  Mug on a table  ");
  form.set("variantId", "11");
  const upload = uploadFields(form);
  assert.equal(upload.get("altText"), "Mug on a table");
  assert.equal(upload.get("variantId"), "11");
  assert.ok(upload.get("image") instanceof File);
  form.set("image", new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }));
  assert.throws(() => uploadFields(form));
  form.set(
    "image",
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.png", {
      type: "image/png",
    }),
  );
  assert.throws(() => uploadFields(form));
});
test("admin session failures do not expire the customer guard", async (t) => {
  let customers = 0,
    admins = 0;
  const stopCustomer = onSessionExpired(() => customers++),
    stopAdmin = onSessionExpired(() => admins++, "admin");
  t.after(() => {
    stopCustomer();
    stopAdmin();
  });
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Session expired" },
      },
      { status: 401 },
    ),
  );
  await assert.rejects(api("get_admin_account_profile"));
  assert.equal(admins, 1);
  assert.equal(customers, 0);
  await assert.rejects(api("get_account_profile"));
  assert.equal(customers, 1);
  assert.equal(admins, 1);
});
test("staff login/logout rotate CSRF and multipart requests leave Content-Type to fetch", async (t) => {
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
  let csrf = 1,
    tokenReads = 0;
  const requests: { path: string; init: RequestInit }[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const path = String(input);
      requests.push({ path, init });
      if (path.endsWith("csrf-token")) {
        tokenReads++;
        return Response.json({ data: { csrfToken: "token-" + csrf } });
      }
      assert.equal(init.credentials, "include");
      assert.equal(
        new Headers(init.headers).get("X-CSRF-TOKEN"),
        "token-" + csrf,
      );
      if (path.endsWith("/admin/auth/login")) {
        csrf++;
        return Response.json({ data: { admin: staff } });
      }
      if (path.endsWith("/images")) {
        assert.equal(new Headers(init.headers).has("Content-Type"), false);
        assert.ok(init.body instanceof FormData);
        return Response.json(
          { data: { image: adminProduct.images[0] } },
          { status: 201 },
        );
      }
      csrf++;
      return new Response(null, { status: 204 });
    },
  );
  await api("post_admin_auth_login", {
    body: { email: "staff@example.com", password: "staff-password" },
  });
  const form = new FormData();
  form.set("image", new File(["photo"], "mug.webp", { type: "image/webp" }));
  form.set("altText", "Mug");
  await api("post_admin_products_id_images", { params: { id: 1 }, form });
  assert.equal(tokenReads, 2);
  await api("delete_admin_auth_session");
  await api("get_auth_csrf_token");
  assert.equal(requests.at(-1)?.path, "/api/v1/auth/csrf-token");
});

test("uncertain inventory writes do not retry automatically and explicit retries retain the operation key", async (t) => {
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
  const attempt = adjustmentInput(
      "11",
      "3",
      "Incoming stock",
      movement.operationKey,
    ),
    bodies: string[] = [];
  let reject = true;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      if (String(input).endsWith("csrf-token"))
        return Response.json({ data: { csrfToken: "test-token" } });
      bodies.push(String(init.body));
      if (reject)
        return Response.json(
          { success: false, error: { code: "BUSY", message: "Try later" } },
          { status: 503 },
        );
      return Response.json({ data: { movement } }, { status: 201 });
    },
  );
  await assert.rejects(
    api("post_admin_inventory_adjustments", { body: attempt }),
  );
  assert.equal(bodies.length, 1);
  reject = false;
  const restored = parseAdjustmentState(
    JSON.parse(JSON.stringify({ attempt, invalid: false })),
  ).attempt;
  assert.ok(restored);
  await api("post_admin_inventory_adjustments", { body: restored });
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0], bodies[1]);
});

test("editing a variant preserves unchanged sale timestamps including milliseconds", async () => {
  const { localDateTime } = await import("../../src/features/admin/inputs.ts");
  const existing = {
    ...adminProduct.variants[0],
    saleStartsAt: "2026-10-21T08:15:37.123Z",
    saleEndsAt: "2026-10-22T09:16:42.456Z",
  };
  const form = new FormData();
  form.set("sku", existing.sku);
  form.set("price", "650");
  form.set("saleStartsAt", localDateTime(existing.saleStartsAt));
  form.set("saleEndsAt", localDateTime(existing.saleEndsAt));
  const result = variantInput(form, existing);
  assert.equal(result.saleStartsAt, existing.saleStartsAt);
  assert.equal(result.saleEndsAt, existing.saleEndsAt);
});
