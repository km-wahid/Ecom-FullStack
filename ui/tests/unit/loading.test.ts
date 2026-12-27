import { test } from "node:test";
import assert from "node:assert/strict";
import { getAccessOptions } from "../../src/features/admin/access.queries.ts";
import { resolveSavedProducts } from "../../src/features/cart/saved-products.queries.ts";
import { api, onSessionExpired, resetCsrf } from "../../src/lib/api/client.ts";
import { accessPermissions, accessRoles } from "../helpers/access-data.ts";
import { pagination, product } from "../helpers/api-data.ts";

test("empty saved lists make no resolver or CSRF requests", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Unexpected request");
  });
  assert.deepEqual(await resolveSavedProducts("wishlist", []), []);
  assert.deepEqual(await resolveSavedProducts("recent", []), []);
  assert.equal(fetch.mock.callCount(), 0);
});
test("nonempty saved lists still resolve with cookies, CSRF and current API product data", async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    value: {},
    configurable: true,
  });
  resetCsrf();
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "window", descriptor);
    else Reflect.deleteProperty(globalThis, "window");
    resetCsrf();
  });
  const paths: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (path: string, init: RequestInit) => {
      paths.push(String(path));
      if (String(path).endsWith("csrf-token"))
        return Response.json({ data: { csrfToken: "saved-token" } });
      assert.equal(init.credentials, "include");
      assert.equal(
        new Headers(init.headers).get("X-CSRF-TOKEN"),
        "saved-token",
      );
      assert.deepEqual(JSON.parse(String(init.body)), { productIds: [1] });
      return Response.json({ data: { products: [product] } });
    },
  );
  assert.deepEqual(await resolveSavedProducts("wishlist", ["1"]), [product]);
  assert.deepEqual(await resolveSavedProducts("recent", ["1"]), [product]);
  assert.deepEqual(paths, [
    "/api/v1/auth/csrf-token",
    "/api/v1/wishlist/resolve",
    "/api/v1/recently-viewed/resolve",
  ]);
});
test("access options fetch only the requested type and retain every page", async (t) => {
  const paths: string[] = [];
  t.mock.method(globalThis, "fetch", async (path: string) => {
    const url = new URL(String(path));
    paths.push(url.pathname);
    const page = Number(url.searchParams.get("page"));
    const rows = url.pathname.endsWith("/roles")
      ? accessRoles.slice(page - 1, page)
      : accessPermissions;
    return Response.json({
      data: rows,
      metadata: pagination(url.pathname.endsWith("/roles") ? 2 : 1, page, 1),
    });
  });
  const roles = await getAccessOptions("roles");
  assert.deepEqual(roles, { roles: accessRoles, permissions: [] });
  assert.equal(paths.length, 2);
  assert.ok(paths.every((p) => p.endsWith("/roles")));
  paths.length = 0;
  const permissions = await getAccessOptions("permissions");
  assert.deepEqual(permissions, { roles: [], permissions: accessPermissions });
  assert.equal(paths.length, 1);
  assert.ok(paths[0].endsWith("/permissions"));
});
test("an aborted profile read cannot expire a newer login while its response is being parsed", async (t) => {
  const controller = new AbortController();
  let expired = 0;
  const stop = onSessionExpired(() => expired++, "admin");
  t.after(stop);
  t.mock.method(globalThis, "fetch", async () => {
    const response = Response.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Old session" },
      },
      { status: 401 },
    );
    const json = response.json.bind(response);
    response.json = async () => {
      controller.abort();
      return json();
    };
    return response;
  });
  await assert.rejects(
    api("get_admin_account_profile", { signal: controller.signal }),
    (e: unknown) => e instanceof DOMException && e.name === "AbortError",
  );
  assert.equal(expired, 0);
});
