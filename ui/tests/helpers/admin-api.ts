import type {
  Admin,
  AdminProduct,
  AdminVariant,
  Category,
  Brand,
  Attribute,
  InventoryAdjustmentInput,
  InventoryMovement,
  Inputs,
  Staff,
  Role,
  Permission,
} from "../../src/lib/api/contracts.ts";
import contract from "../../src/lib/api/operations.json" with { type: "json" };
import { validateSchema } from "../../src/lib/api/validate.ts";
import { adminProduct, staff, attribute, catalogGrants } from "./admin-data.ts";
import { category, pagination } from "./api-data.ts";
import {
  accessStaff,
  accessRoles,
  accessPermissions,
  owner,
} from "./access-data.ts";
import { handleAccess } from "./access-api.ts";
export type AdminTestState = {
  admin: Admin | null;
  staffAccounts: Staff[];
  roles: Role[];
  permissions: Permission[];
  products: AdminProduct[];
  categories: Category[];
  brands: Brand[];
  attributes: Attribute[];
  movements: {
    request: InventoryAdjustmentInput;
    movement: InventoryMovement;
  }[];
};
export function adminState(): AdminTestState {
  return {
    admin: null,
    staffAccounts: structuredClone(accessStaff),
    roles: structuredClone(accessRoles),
    permissions: structuredClone(accessPermissions),
    products: structuredClone([adminProduct]),
    categories: structuredClone([category]),
    brands: [],
    attributes: structuredClone([attribute]),
    movements: [],
  };
}
function input<K extends keyof Inputs>(
  operation: K,
  value: unknown,
): value is Inputs[K] {
  return validateSchema(contract.operations[operation].request, value);
}
export function handleAdmin(
  path: string,
  method: string,
  query: URLSearchParams,
  body: Record<string, unknown>,
  state: AdminTestState & { csrf: number },
  send: (value: unknown, status?: number) => void,
  sendImage: () => void,
): boolean {
  if (!path.startsWith("/api/v1/admin/")) return false;
  const ok = (value: unknown, status = 200) => {
      send(value, status);
      return true;
    },
    fail = (status: number, message: string) =>
      ok({ success: false, error: { code: "TEST_ADMIN", message } }, status);
  if (path === "/api/v1/admin/auth/login") {
    if (body.email === "mfa@example.com") {
      state.csrf++;
      return ok({ data: { mfaRequired: true } }, 202);
    }
    if (
      body.password !== "staff-password" ||
      ![
        "staff@example.com",
        "inventory@example.com",
        "catalog@example.com",
        "empty@example.com",
        "owner@example.com",
        "access-reader@example.com",
      ].includes(String(body.email))
    )
      return fail(401, "Invalid staff credentials");
    state.admin = {
      ...staff,
      permissions:
        body.email === "inventory@example.com"
          ? ["inventory.adjust"]
          : body.email === "catalog@example.com"
            ? catalogGrants
            : body.email === "empty@example.com"
              ? []
              : staff.permissions,
    };
    if (body.email === "owner@example.com") state.admin = { ...owner };
    if (body.email === "access-reader@example.com")
      state.admin = {
        ...staff,
        permissions: ["staff.view", "role.view", "permission.view"],
      };
    state.csrf++;
    return ok({ data: { admin: state.admin } });
  }
  if (path === "/api/v1/admin/auth/session") {
    state.admin = null;
    state.csrf++;
    return ok(undefined, 204);
  }
  if (!state.admin) return fail(401, "Staff sign in required");
  if (path === "/api/v1/admin/account/profile") {
    if (method === "PATCH") {
      if (!input("patch_admin_account_profile", body))
        return fail(422, "Invalid name");
      state.admin = { ...state.admin, fullName: String(body.fullName).trim() };
    }
    return ok({ data: { admin: state.admin } });
  }
  const operation = Object.values(contract.operations).find(
    (op) =>
      op.method === method &&
      new RegExp("^" + op.path.replace(/\{[^}]+\}/g, "[^/]+") + "$").test(path),
  );
  if (
    !state.admin.isSuperAdmin &&
    (!operation ||
      operation.superAdminOnly ||
      (operation.permission &&
        !state.admin.permissions.includes(operation.permission)))
  )
    return fail(403, "Missing staff permission");
  if (handleAccess(path, method, query, body, state, send)) return true;
  const page = Math.max(1, Number(query.get("page") ?? 1)),
    perPage = Number(query.get("perPage") ?? 20);
  if (path === "/api/v1/admin/products") {
    if (method === "POST") {
      if (!input("post_admin_products", body))
        return fail(422, "Invalid product input");
      const cat = state.categories.find((c) => c.id === body.categoryId);
      if (!cat) return fail(422, "Choose a category");
      const id = Math.max(0, ...state.products.map((p) => p.id)) + 1;
      const created: AdminProduct = {
        ...structuredClone(adminProduct),
        id,
        name: body.name,
        slug: body.slug,
        category: cat,
        categoryId: cat.id,
        brandId: body.brandId ?? null,
        summary: body.summary ?? null,
        description: body.description ?? null,
        keywords: body.keywords ?? "",
        status: "draft",
        images: [],
        attributes: [],
        publishedAt: null,
        variants: body.variants.map((v, index): AdminVariant => ({
          ...structuredClone(adminProduct.variants[0]),
          id: id * 100 + index,
          productId: id,
          sku: v.sku,
          optionSignature: v.optionSignature ?? "default",
          price: v.price,
          currentPrice: v.price,
          costPrice: v.costPrice ?? null,
          attributes: [],
          stockQty: 0,
          reservedQty: 0,
          availableQty: 0,
          inStock: false,
          minPurchaseQty: v.minPurchaseQty ?? 1,
          maxPurchaseQty: v.maxPurchaseQty ?? null,
          isActive: true,
        })),
      };
      state.products.push(created);
      return ok({ data: { product: created } }, 201);
    }
    const q = (query.get("q") ?? "").toLowerCase(),
      status = query.get("status");
    const matches = state.products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (!status || p.status === status),
    );
    return ok({
      data: matches.slice((page - 1) * perPage, page * perPage),
      metadata: pagination(matches.length, page, perPage),
    });
  }
  if (path === "/api/v1/admin/inventory/adjustments") {
    if (
      !input("post_admin_inventory_adjustments", body) ||
      body.changeQty === 0
    )
      return fail(422, "Invalid adjustment");
    const previous = state.movements.find(
      (m) => m.request.operationKey === body.operationKey,
    );
    if (previous)
      return JSON.stringify(previous.request) === JSON.stringify(body)
        ? ok({ data: { movement: previous.movement } }, 201)
        : fail(409, "Operation reference was used for a different payload");
    const variant = state.products
      .flatMap((p) => p.variants)
      .find((v) => v.id === body.variantId);
    if (!variant) return fail(404, "Variant not found");
    if (variant.stockQty + body.changeQty < variant.reservedQty)
      return fail(409, "Physical stock cannot be below reserved stock");
    variant.stockQty += body.changeQty;
    variant.availableQty = variant.stockQty - variant.reservedQty;
    variant.inStock = variant.availableQty > 0;
    const movement: InventoryMovement = {
      id: String(state.movements.length + 1),
      variantId: variant.id,
      changeQty: body.changeQty,
      reason: "adjustment",
      operationKey: body.operationKey,
      note: body.note,
      actorAdminId: state.admin.id,
      createdAt: new Date().toISOString(),
    };
    state.movements.push({ request: body, movement });
    return ok({ data: { movement } }, 201);
  }
  const parts = path.split("/"),
    kind = parts[4],
    id = Number(parts[5]);
  if (kind === "products") {
    const product = state.products.find((p) => p.id === id);
    if (!product) return fail(404, "Product not found");
    if (parts.length === 6) {
      if (method === "GET") return ok({ data: { product } });
      if (method === "DELETE") {
        state.products = state.products.filter((p) => p.id !== id);
        return ok(undefined, 204);
      }
      if (input("patch_admin_products_id", body)) {
        const { categoryId, brandId, ...changes } = body;
        Object.assign(product, changes);
        if (categoryId) {
          product.categoryId = categoryId;
          product.category =
            state.categories.find((c) => c.id === categoryId) ??
            product.category;
        }
        if (brandId !== undefined) product.brandId = brandId;
        return ok({ data: { product } });
      }
      return fail(422, "Invalid product input");
    }
    if (parts[6] === "images") {
      if (parts[8] === "content") {
        sendImage();
        return true;
      }
      const imageId = Number(parts[7]);
      if (method === "POST") {
        if (!(body.image instanceof File))
          return fail(422, "Image is required");
        const image = {
          id: Math.max(0, ...product.images.map((i) => i.id)) + 1,
          productId: id,
          variantId: body.variantId ? Number(body.variantId) : null,
          altText: String(body.altText),
          sortOrder: product.images.length,
          url: "",
        };
        product.images.push(image);
        return ok({ data: { image } }, 201);
      }
      if (method === "DELETE") {
        product.images = product.images.filter((i) => i.id !== imageId);
        return ok(undefined, 204);
      }
      if (
        parts[7] === "order" &&
        input("put_admin_products_id_images_order", body)
      ) {
        product.images.sort(
          (a, b) => body.imageIds.indexOf(a.id) - body.imageIds.indexOf(b.id),
        );
        product.images.forEach((i, index) => (i.sortOrder = index));
        return ok({ data: { images: product.images } });
      }
      const image = product.images.find((i) => i.id === imageId);
      if (!image) return fail(404, "Image not found");
      if (input("patch_admin_products_id_images_imageId", body))
        Object.assign(image, body);
      return ok({ data: { image } });
    }
    if (
      parts[6] === "attributes" &&
      input("put_admin_products_id_attributes", body)
    ) {
      product.attributes = state.attributes.flatMap((a) =>
        a.values
          .filter((v) => body.valueIds.includes(v.id))
          .map((v) => ({
            attributeId: a.id,
            valueId: v.id,
            name: a.name,
            slug: a.slug,
            value: v.value,
          })),
      );
      return ok(undefined, 204);
    }
    if (parts[6] === "variants") {
      if (method === "POST" && input("post_admin_products_id_variants", body)) {
        const v: AdminVariant = {
          ...structuredClone(adminProduct.variants[0]),
          id:
            Math.max(
              ...state.products.flatMap((p) => p.variants.map((v) => v.id)),
            ) + 1,
          productId: id,
          sku: body.sku,
          price: body.price,
          currentPrice: body.price,
          optionSignature: body.optionSignature ?? "default",
          attributes: [],
          stockQty: 0,
          reservedQty: 0,
          availableQty: 0,
          inStock: false,
        };
        product.variants.push(v);
        return ok({ data: { variant: v } }, 201);
      }
      const variant = product.variants.find((v) => v.id === Number(parts[7]));
      if (!variant) return fail(404, "Variant not found");
      if (
        parts[8] === "attributes" &&
        input("put_admin_products_id_variants_variantId_attributes", body)
      ) {
        variant.attributes = product.attributes.filter((a) =>
          body.valueIds.includes(a.valueId),
        );
        return ok(undefined, 204);
      }
      if (method === "DELETE") {
        product.variants = product.variants.filter((v) => v.id !== variant.id);
        return ok(undefined, 204);
      }
      if (input("patch_admin_products_id_variants_variantId", body)) {
        const { isActive, ...changes } = body;
        Object.assign(variant, changes);
        if (body.price) variant.currentPrice = body.price;
        if (isActive !== undefined)
          variant.isActive = [true, 1, "1", "true", "on"].includes(isActive);
        return ok({ data: { variant } });
      }
    }
  }
  if (kind === "categories") {
    if (method === "GET")
      return ok({
        data: state.categories.slice((page - 1) * perPage, page * perPage),
        metadata: pagination(state.categories.length, page, perPage),
      });
    if (method === "DELETE") {
      state.categories = state.categories.filter((c) => c.id !== id);
      return ok(undefined, 204);
    }
    if (method === "POST" && input("post_admin_categories", body)) {
      const c: Category = {
        ...category,
        id: Math.max(...state.categories.map((c) => c.id), 0) + 1,
        name: body.name,
        slug: body.slug,
        parentId: body.parentId ?? null,
        description: body.description ?? null,
        isVisible: true,
        sortOrder: body.sortOrder ?? 0,
      };
      state.categories.push(c);
      return ok({ data: { category: c } }, 201);
    }
    const c = state.categories.find((c) => c.id === id);
    if (c && input("patch_admin_categories_id", body)) {
      const { isVisible, ...changes } = body;
      Object.assign(c, changes);
      if (isVisible !== undefined)
        c.isVisible = [true, 1, "1", "true", "on"].includes(isVisible);
      return ok({ data: { category: c } });
    }
  }
  if (kind === "brands") {
    if (method === "GET")
      return ok({
        data: state.brands.slice((page - 1) * perPage, page * perPage),
        metadata: pagination(state.brands.length, page, perPage),
      });
    if (method === "POST" && input("post_admin_brands", body)) {
      const brand = {
        id: Math.max(...state.brands.map((b) => b.id), 0) + 1,
        name: body.name,
        slug: body.slug,
        isActive: true,
      };
      state.brands.push(brand);
      return ok({ data: { brand } }, 201);
    }
    const brand = state.brands.find((b) => b.id === id);
    if (brand) {
      if (method === "DELETE") {
        brand.isActive = false;
        return ok(undefined, 204);
      }
      if (input("patch_admin_brands_id", body)) {
        if (body.name) brand.name = body.name;
        if (body.slug) brand.slug = body.slug;
        if (body.isActive !== undefined)
          brand.isActive = [true, 1, "1", "true", "on"].includes(body.isActive);
        return ok({ data: { brand } });
      }
    }
  }
  if (kind === "attributes") {
    if (method === "GET")
      return ok({
        data: state.attributes.slice((page - 1) * perPage, page * perPage),
        metadata: pagination(state.attributes.length, page, perPage),
      });
    if (
      parts.length === 5 &&
      method === "POST" &&
      input("post_admin_attributes", body)
    ) {
      const a = {
        id: Math.max(...state.attributes.map((a) => a.id), 0) + 1,
        name: body.name,
        slug: body.slug,
        values: [],
      };
      state.attributes.push(a);
      return ok({ data: { attribute: a } }, 201);
    }
    const attribute = state.attributes.find((a) => a.id === id);
    if (!attribute) return fail(404, "Attribute not found");
    if (parts.length === 6) {
      if (method === "DELETE") {
        state.attributes = state.attributes.filter((a) => a.id !== id);
        return ok(undefined, 204);
      }
      if (input("patch_admin_attributes_id", body))
        Object.assign(attribute, body);
      return ok({ data: { attribute } });
    }
    if (
      parts[7] === "order" &&
      input("put_admin_attributes_id_values_order", body)
    ) {
      attribute.values.sort(
        (a, b) => body.valueIds.indexOf(a.id) - body.valueIds.indexOf(b.id),
      );
      attribute.values.forEach((v, index) => (v.sortOrder = index));
      return ok({ data: { values: attribute.values } });
    }
    if (method === "POST" && input("post_admin_attributes_id_values", body)) {
      const value = {
        id:
          Math.max(
            ...state.attributes.flatMap((a) => a.values.map((v) => v.id)),
            0,
          ) + 1,
        attributeId: id,
        value: body.value,
        sortOrder: attribute.values.length,
      };
      attribute.values.push(value);
      return ok({ data: { value } }, 201);
    }
    const value = attribute.values.find((v) => v.id === Number(parts[7]));
    if (method === "DELETE") {
      attribute.values = attribute.values.filter(
        (v) => v.id !== Number(parts[7]),
      );
      return ok(undefined, 204);
    }
    if (value && input("patch_admin_attributes_id_values_valueId", body)) {
      value.value = body.value;
      return ok({ data: { value } });
    }
  }
  return fail(404, "Admin test endpoint not found");
}
