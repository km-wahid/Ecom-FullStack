import type { ShoppingCart as Cart } from "../cart/cart.mapping.ts";
import type { CheckoutDraft } from "./checkout.store.ts";
export function reviewFingerprint(
  cart: Cart | null,
  details: CheckoutDraft,
  customerId: number | null,
): string {
  return JSON.stringify({
    items: cart?.items,
    details,
    customerId,
  });
}
