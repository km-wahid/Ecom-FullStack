import type { Cart, CartLine } from "../../lib/api/contracts.ts";
export type ShoppingCartLine = Omit<
  CartLine,
  "id" | "productId" | "variantId"
> & { id: string; productId: string; variantId: string };
export type ShoppingCart = Omit<Cart, "items"> & { items: ShoppingCartLine[] };
export function mapCart(value: Cart): ShoppingCart {
  return {
    ...value,
    items: value.items.map((line) => ({
      ...line,
      id: String(line.id),
      productId: String(line.productId),
      variantId: String(line.variantId),
    })),
  };
}
