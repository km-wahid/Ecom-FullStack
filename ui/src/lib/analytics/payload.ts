import type { AnalyticsEvent } from "./events.ts";
import { safePage } from "./events.ts";
export function analyticsPayload(
  event: AnalyticsEvent,
): Record<string, unknown> {
  if (event.name === "page_view") return { page_path: safePage(event.path) };
  if (event.name === "search") return { result_count: event.resultCount };
  return {
    currency: "BDT",
    items: event.items.map((item) => ({
      item_id: item.id,
      item_name: item.name,
      price: item.pricePoisha / 100,
      quantity: item.quantity,
    })),
  };
}
