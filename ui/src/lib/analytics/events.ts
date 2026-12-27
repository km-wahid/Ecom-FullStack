export type AnalyticsItem = {
  id: string;
  name: string;
  pricePoisha: number;
  quantity: number;
};
export type AnalyticsEvent =
  | { name: "page_view"; path: string }
  | {
      name:
        | "view_item_list"
        | "select_item"
        | "view_item"
        | "add_to_wishlist"
        | "add_to_cart"
        | "remove_from_cart"
        | "view_cart"
        | "begin_checkout";
      items: AnalyticsItem[];
    }
  | { name: "search"; resultCount: number };
export function safePage(path: string): string {
  if (/^\/products\/[^/]+$/.test(path)) return "/products/detail";
  if (/^\/categories\/[^/]+$/.test(path)) return "/categories/detail";
  if (/^\/collections\/[^/]+$/.test(path)) return "/collections/detail";
  if (/^\/support\/[^/]+$/.test(path)) return "/support/ticket";
  return [
    "/",
    "/shop",
    "/search",
    "/wishlist",
    "/cart",
    "/checkout",
    "/login",
    "/signup",
    "/account",
    "/account/addresses",
    "/account/reviews",
    "/account/support",
    "/support",
    "/collections",
  ].includes(path)
    ? path
    : "/information";
}
