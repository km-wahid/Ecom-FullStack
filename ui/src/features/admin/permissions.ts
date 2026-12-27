import contract from "../../lib/api/operations.json" with { type: "json" };
import type { Admin, Responses } from "../../lib/api/contracts.ts";
export function canUse(
  admin: Admin | null,
  operation: keyof Responses,
): boolean {
  if (!admin) return false;
  const { permission, superAdminOnly } = contract.operations[operation];
  if (admin.isSuperAdmin) return true;
  return (
    !superAdminOnly && (!permission || admin.permissions.includes(permission))
  );
}
export function adminPage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= 100000 ? page : 1;
}
export function validId(value: string): boolean {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}
