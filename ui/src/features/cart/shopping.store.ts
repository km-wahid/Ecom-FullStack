import { createBrowserStore } from "../../lib/browser-store.ts";
import { isRecord } from "../../lib/api/validate.ts";
import { parseIds } from "./cart.utils.ts";
export type SavedShopping = { wishlist: string[]; recent: string[] };
export function parseSavedShopping(value: unknown): SavedShopping {
  const ids = (key: "wishlist" | "recent", max: number) =>
    parseIds(isRecord(value) ? value[key] : undefined)
      .filter((id) => /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647)
      .slice(0, max);
  return { wishlist: ids("wishlist", 100), recent: ids("recent", 8) };
}
export const shoppingStore = createBrowserStore<SavedShopping>(
  "chinashop-shopping-v2",
  { wishlist: [], recent: [] },
  parseSavedShopping,
);
