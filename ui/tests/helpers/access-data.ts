import type {
  Permission,
  Role,
  Staff,
  Admin,
} from "../../src/lib/api/contracts.ts";
export const accessPermissions: Permission[] = [
  {
    id: 1,
    key: "staff.view",
    module: "admin",
    description: "Manage staff access",
  },
  { id: 2, key: "product.create", module: "catalog", description: null },
  { id: 3, key: "inventory.adjust", module: "inventory", description: null },
];
export const accessRoles: Role[] = [
  {
    id: 1,
    name: "Owner",
    slug: "owner",
    description: null,
    isSystem: true,
    permissions: accessPermissions,
  },
  {
    id: 2,
    name: "Catalog team",
    slug: "catalog-team",
    description: null,
    isSystem: false,
    permissions: [accessPermissions[1]],
  },
];
export const owner: Admin = {
  id: 2,
  fullName: "Test Owner",
  email: "owner@example.com",
  isSuperAdmin: true,
  permissions: accessPermissions.map((p) => p.key),
};
export const accessStaff: Staff[] = [
  {
    id: 1,
    fullName: "Test Staff",
    email: "staff@example.com",
    status: "active",
    isSuperAdmin: false,
    lastLoginAt: null,
    createdAt: null,
    roles: [accessRoles[1]],
  },
  {
    ...owner,
    status: "active",
    lastLoginAt: null,
    createdAt: null,
    roles: [accessRoles[0]],
  },
];
