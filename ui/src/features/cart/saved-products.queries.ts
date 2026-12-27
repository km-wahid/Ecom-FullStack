import { api } from "../../lib/api/client.ts";
import type { Product } from "../../lib/api/contracts.ts";

export function resolveSavedProducts(
  kind: "wishlist" | "recent",
  ids: readonly string[],
): Promise<Product[]> {
  if (!ids.length) return Promise.resolve([]);
  return api(
    kind === "wishlist"
      ? "post_wishlist_resolve"
      : "post_recently_viewed_resolve",
    {
      body: { productIds: ids.map(Number) },
    },
  ).then((r) => r.data.products);
}
