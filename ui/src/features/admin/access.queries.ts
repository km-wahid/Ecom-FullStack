import { api } from "../../lib/api/client.ts";
import { allPages } from "../../lib/api/pages.ts";
import type { Role, Permission } from "../../lib/api/contracts.ts";

export type AccessOptions = { roles: Role[]; permissions: Permission[] };
export async function getAccessOptions(
  scope: "roles" | "permissions",
  signal?: AbortSignal,
): Promise<AccessOptions> {
  if (scope === "roles")
    return {
      roles: await allPages((page) =>
        api("get_admin_roles", {
          query: new URLSearchParams({ page: String(page), perPage: "100" }),
          signal,
        }),
      ),
      permissions: [],
    };
  return {
    roles: [],
    permissions: await allPages((page) =>
      api("get_admin_permissions", {
        query: new URLSearchParams({ page: String(page), perPage: "100" }),
        signal,
      }),
    ),
  };
}
