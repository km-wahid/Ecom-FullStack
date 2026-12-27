import { test } from "node:test";
import assert from "node:assert/strict";
import { canUse } from "../../src/features/admin/permissions.ts";
import { api, ApiError, resetCsrf } from "../../src/lib/api/client.ts";
import { isResponse, validateSchema } from "../../src/lib/api/validate.ts";
import contract from "../../src/lib/api/operations.json" with { type: "json" };
import { owner, accessStaff, accessRoles } from "../helpers/access-data.ts";
import { staff } from "../helpers/admin-data.ts";
import { pagination } from "../helpers/api-data.ts";

test("access management requires effective permission for reads and super admin for writes", () => {
  const reader = { ...staff, permissions: ["staff.view"] };
  assert.equal(canUse(staff, "get_admin_staff"), false);
  assert.equal(canUse(reader, "get_admin_staff"), true);
  for (const operation of [
    "post_admin_staff",
    "patch_admin_staff_id",
    "delete_admin_staff_id",
    "put_admin_staff_id_roles",
    "post_admin_roles",
    "patch_admin_roles_id",
    "delete_admin_roles_id",
    "put_admin_roles_id_permissions",
  ] as const) {
    assert.equal(canUse(reader, operation), false);
    assert.equal(canUse(owner, operation), true);
    assert.equal(canUse({ ...owner, permissions: [] }, operation), true);
  }
});
test("staff/role contracts validate assignment limits and complete list data", () => {
  assert.equal(
    isResponse("get_admin_staff", {
      data: accessStaff,
      metadata: pagination(2, 1, 20),
    }),
    true,
  );
  assert.equal(
    isResponse("post_admin_roles", { data: { role: accessRoles[1] } }),
    true,
  );
  assert.equal(
    validateSchema(contract.operations.post_admin_staff.request, {
      fullName: "New staff",
      email: "new@example.com",
      password: "short",
    }),
    false,
  );
  assert.equal(
    validateSchema(contract.operations.put_admin_staff_id_roles.request, {
      roleIds: [],
    }),
    true,
  );
  assert.equal(
    validateSchema(contract.operations.put_admin_staff_id_roles.request, {
      roleIds: [1, 1],
    }),
    false,
  );
  assert.equal(
    validateSchema(contract.operations.put_admin_staff_id_roles.request, {
      roleIds: Array.from({ length: 21 }, (_, i) => i + 1),
    }),
    false,
  );
  assert.equal(
    validateSchema(contract.operations.put_admin_roles_id_permissions.request, {
      permissionIds: ["1"],
    }),
    false,
  );
  assert.equal(
    validateSchema(contract.operations.put_admin_roles_id_permissions.request, {
      permissionIds: Array.from({ length: 101 }, (_, i) => i + 1),
    }),
    false,
  );
});
test("last-super-admin API rejection reaches the caller without a success or automatic retry", async (t) => {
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
  let writes = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (path: string, init: RequestInit) => {
      if (String(path).endsWith("csrf-token"))
        return Response.json({ data: { csrfToken: "access-token" } });
      writes++;
      assert.equal(init.credentials, "include");
      assert.equal(
        new Headers(init.headers).get("X-CSRF-TOKEN"),
        "access-token",
      );
      assert.deepEqual(JSON.parse(String(init.body)), { isSuperAdmin: false });
      return Response.json(
        {
          success: false,
          error: {
            code: "LAST_SUPERADMIN",
            message: "Keep at least one active superadmin",
          },
        },
        { status: 422 },
      );
    },
  );
  await assert.rejects(
    api("patch_admin_staff_id", {
      params: { id: owner.id },
      body: { isSuperAdmin: false },
    }),
    (e: unknown) =>
      e instanceof ApiError &&
      e.status === 422 &&
      e.message === "Keep at least one active superadmin",
  );
  assert.equal(writes, 1);
});
