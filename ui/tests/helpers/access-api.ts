import type { AdminTestState } from "./admin-api.ts";
import type { Inputs, Staff, Role } from "../../src/lib/api/contracts.ts";
import contract from "../../src/lib/api/operations.json" with { type: "json" };
import { validateSchema } from "../../src/lib/api/validate.ts";
import { pagination } from "./api-data.ts";
function input<K extends keyof Inputs>(
  operation: K,
  body: unknown,
): body is Inputs[K] {
  return validateSchema(contract.operations[operation].request, body);
}
export function handleAccess(
  path: string,
  method: string,
  query: URLSearchParams,
  body: Record<string, unknown>,
  state: AdminTestState,
  send: (value: unknown, status?: number) => void,
): boolean {
  const parts = path.split("/"),
    kind = parts[4],
    id = Number(parts[5]);
  if (!["staff", "roles", "permissions"].includes(kind)) return false;
  const ok = (value: unknown, status = 200) => {
    send(value, status);
    return true;
  };
  const fail = (message: string, status = 422) =>
    ok({ success: false, error: { code: "TEST_ACCESS", message } }, status);
  if (method === "GET") {
    const page = Number(query.get("page") ?? 1),
      perPage = Number(query.get("perPage") ?? 20);
    const rows =
      kind === "staff"
        ? state.staffAccounts
        : kind === "roles"
          ? state.roles
          : state.permissions;
    return ok({
      data: rows.slice((page - 1) * perPage, page * perPage),
      metadata: pagination(rows.length, page, perPage),
    });
  }
  if (!state.admin?.isSuperAdmin)
    return fail("An active superadmin is required", 403);
  if (kind === "staff") {
    if (method === "POST" && input("post_admin_staff", body)) {
      const staff: Staff = {
        id: Math.max(0, ...state.staffAccounts.map((s) => s.id)) + 1,
        fullName: body.fullName,
        email: body.email,
        status: "active",
        isSuperAdmin: false,
        lastLoginAt: null,
        createdAt: null,
        roles: [],
      };
      state.staffAccounts.push(staff);
      return ok({ data: { staff } }, 201);
    }
    const target = state.staffAccounts.find((s) => s.id === id);
    if (!target) return fail("Staff account not found", 404);
    if (parts[6] === "roles" && input("put_admin_staff_id_roles", body)) {
      target.roles = state.roles.filter((r) => body.roleIds.includes(r.id));
      return ok({ data: { staff: target } });
    }
    if (method === "DELETE" && id === state.admin.id)
      return fail("A signed-in admin cannot delete their own account");
    if (method === "PATCH" && !input("patch_admin_staff_id", body))
      return fail("Invalid staff input");
    const removing =
      method === "DELETE" ||
      body.status === "suspended" ||
      body.isSuperAdmin === false;
    if (
      target.isSuperAdmin &&
      target.status === "active" &&
      removing &&
      !state.staffAccounts.some(
        (s) => s.id !== id && s.isSuperAdmin && s.status === "active",
      )
    )
      return fail("Keep at least one active superadmin");
    if (method === "DELETE") {
      state.staffAccounts = state.staffAccounts.filter((s) => s.id !== id);
      return ok(undefined, 204);
    }
    if (typeof body.fullName === "string") target.fullName = body.fullName;
    if (body.status === "active" || body.status === "suspended")
      target.status = body.status;
    if (typeof body.isSuperAdmin === "boolean")
      target.isSuperAdmin = body.isSuperAdmin;
    return ok({ data: { staff: target } });
  }
  if (kind === "roles") {
    if (method === "POST" && input("post_admin_roles", body)) {
      const role: Role = {
        id: Math.max(0, ...state.roles.map((r) => r.id)) + 1,
        name: body.name,
        slug: body.slug,
        description: body.description ?? null,
        isSystem: false,
        permissions: [],
      };
      state.roles.push(role);
      return ok({ data: { role } }, 201);
    }
    const role = state.roles.find((r) => r.id === id);
    if (!role) return fail("Role not found", 404);
    if (role.isSystem) return fail("System roles cannot be changed");
    if (
      parts[6] === "permissions" &&
      input("put_admin_roles_id_permissions", body)
    ) {
      role.permissions = state.permissions.filter((p) =>
        body.permissionIds.includes(p.id),
      );
      return ok({ data: { role } });
    }
    if (method === "DELETE") {
      if (state.staffAccounts.some((s) => s.roles.some((r) => r.id === id)))
        return fail("Remove staff assignments before deleting this role");
      state.roles = state.roles.filter((r) => r.id !== id);
      return ok(undefined, 204);
    }
    if (input("patch_admin_roles_id", body)) {
      Object.assign(role, body);
      return ok({ data: { role } });
    }
  }
  return fail("Invalid access input");
}
