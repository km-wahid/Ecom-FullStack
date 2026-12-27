import { createBrowserStore } from "../../lib/browser-store.ts";
import {
  emptyDetails,
  parseCheckout,
  type CheckoutDetails,
} from "./checkout.validation.ts";
export type CheckoutLocation = {
  divisionId: string;
  districtId: string;
  areaId: string;
};
export type CheckoutDraft = CheckoutDetails & CheckoutLocation;
const empty = { ...emptyDetails, divisionId: "", districtId: "", areaId: "" };

export function parseCheckoutDraft(value: unknown): CheckoutDraft {
  const source =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  function id(candidate: unknown) {
    return typeof candidate === "string" &&
      /^[1-9]\d*$/.test(candidate) &&
      Number(candidate) <= 2147483647
      ? candidate
      : "";
  }
  const divisionId = id(source.divisionId);
  const districtId = divisionId ? id(source.districtId) : "";
  return {
    ...parseCheckout(value),
    divisionId,
    districtId,
    areaId: districtId ? id(source.areaId) : "",
  };
}
export const checkoutStore = createBrowserStore<CheckoutDraft>(
  "chinashop-checkout-v2",
  empty,
  parseCheckoutDraft,
  "sessionStorage",
);
export function clearCheckoutDraft() {
  checkoutStore.update(() => ({ ...empty }));
}
