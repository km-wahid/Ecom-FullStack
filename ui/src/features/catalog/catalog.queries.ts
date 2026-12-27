import { cache } from "react";
import { allPages } from "../../lib/api/pages.ts";
import { api, ApiError } from "../../lib/api/client.ts";
import { mapCategory, mapProduct } from "./catalog.mapping.ts";
import type { CatalogQuery, CatalogResult, Product } from "./catalog.types.ts";
export const startingPrice = (product: Product) =>
  product.variants.length
    ? Math.min(...product.variants.map((v) => v.price))
    : 0;
export const availableStock = (product: Product) =>
  product.variants.some(
    (v) =>
      v.stock >= (v.minQuantity ?? 1) &&
      v.purchaseLimit >= (v.minQuantity ?? 1),
  );
// The layout can finish loading categories before the lazy route asks for them.
const categoryReuseMs = 5_000;
let categoriesLoadedAt = 0;
let categoriesRequest: Promise<ReturnType<typeof mapCategory>[]> | undefined;
export function getCategories() {
  if (
    categoriesLoadedAt &&
    Date.now() - categoriesLoadedAt >= categoryReuseMs
  ) {
    categoriesRequest = undefined;
    categoriesLoadedAt = 0;
  }
  categoriesRequest ??= allPages((page) =>
    api("get_categories", {
      query: new URLSearchParams({ page: String(page), perPage: "100" }),
    }),
  )
    .then((categories) => {
      const result = categories.map(mapCategory);
      categoriesLoadedAt = Date.now();
      return result;
    })
    .catch((error: unknown) => {
      categoriesRequest = undefined;
      throw error;
    });
  return categoriesRequest;
}
export const getBrands = () =>
  allPages((page) =>
    api("get_brands", {
      query: new URLSearchParams({ page: String(page), perPage: "100" }),
    }),
  );
export const getAttributes = () =>
  allPages((page) =>
    api("get_attributes", {
      query: new URLSearchParams({ page: String(page), perPage: "100" }),
    }),
  );
export const getCategoryBySlug = cache(async (slug: string) => {
  try {
    return mapCategory(
      (await api("get_categories_slug", { params: { slug } })).data.category,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
});
export const getCollections = async () =>
  (
    await allPages((page) =>
      api("get_collections", {
        query: new URLSearchParams({ page: String(page), perPage: "100" }),
      }),
    )
  ).map((collection) => ({ ...collection, id: String(collection.id) }));
export const getCollectionBySlug = cache(async (slug: string) => {
  try {
    const { data } = await api("get_collections_slug", { params: { slug } });
    return {
      ...data.collection,
      id: String(data.collection.id),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
});
export const getProductBySlug = cache(async (slug: string) => {
  try {
    return mapProduct(
      (await api("get_products_slug", { params: { slug } })).data.product,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
});
type SearchParams = Record<string, string | string[] | undefined>;
export function parseCatalogQuery(params: SearchParams): CatalogQuery {
  const value = (key: string) =>
    typeof params[key] === "string" ? params[key] : undefined;
  const slug = (key: string) => {
    const v = value(key);
    return v && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 180
      ? v
      : undefined;
  };
  const amount = (key: string) => {
    const input = value(key);
    if (!input || !/^\d+(\.\d{1,2})?$/.test(input)) return undefined;
    const [whole, fraction = ""] = input.split(".");
    const n = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
    return n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : undefined;
  };
  const min = amount("min"),
    max = amount("max"),
    sort = value("sort"),
    page = Number(value("page")),
    rating = Number(value("minRating"));
  const sorts: NonNullable<CatalogQuery["sort"]>[] = [
    "newest",
    "oldest",
    "name",
    "price-asc",
    "price-desc",
    "best_selling",
    "rating_desc",
  ];
  const attributes = params.attributeValueIds;
  return {
    q: value("q")?.trim().slice(0, 120) || undefined,
    category: slug("category"),
    brand: slug("brand"),
    collection: slug("collection"),
    min: min !== undefined && max !== undefined && min > max ? undefined : min,
    max: min !== undefined && max !== undefined && min > max ? undefined : max,
    available: value("available") === "true",
    onSale: value("onSale") === "true",
    minRating: rating >= 1 && rating <= 5 ? rating : undefined,
    attributeValueIds: [
      ...new Set(
        (Array.isArray(attributes)
          ? attributes
          : attributes
            ? [attributes]
            : []
        ).filter(
          (v) => /^\d+$/.test(v) && Number(v) > 0 && Number(v) <= 2147483647,
        ),
      ),
    ].slice(0, 20),
    sort: sorts.find((s) => s === sort) ?? "newest",
    page: Number.isSafeInteger(page) && page > 0 && page <= 100000 ? page : 1,
  };
}
export function catalogParams(query: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    perPage: "12",
  });
  for (const key of ["q", "category", "brand", "collection"] as const)
    if (query[key]) params.set(key, query[key]);
  if (query.min !== undefined) params.set("minPrice", String(query.min));
  if (query.max !== undefined) params.set("maxPrice", String(query.max));
  if (query.available) params.set("inStock", "true");
  if (query.onSale) params.set("onSale", "true");
  if (query.minRating) params.set("minRating", String(query.minRating));
  query.attributeValueIds?.forEach((id) =>
    params.append("attributeValueIds[]", id),
  );
  params.set(
    "sort",
    query.sort === "price-asc"
      ? "price_asc"
      : query.sort === "price-desc"
        ? "price_desc"
        : query.sort === "curated"
          ? "newest"
          : (query.sort ?? "newest"),
  );
  return params;
}
export async function getProducts(
  query: CatalogQuery = {},
): Promise<CatalogResult> {
  let response = await api("get_products", { query: catalogParams(query) });
  const last = Math.max(1, response.metadata.lastPage);
  if ((query.page ?? 1) > last) {
    query = { ...query, page: last };
    response = await api("get_products", { query: catalogParams(query) });
  }
  return {
    products: response.data.map(mapProduct),
    total: response.metadata.total,
    page: Math.max(1, response.metadata.currentPage),
    pages: Math.max(1, response.metadata.lastPage),
    pageSize: response.metadata.perPage,
    query,
  };
}
