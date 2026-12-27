import { loadCatalogListing } from "@/components/products/catalog-listing";
import {
  parseCatalogQuery,
} from "@/features/catalog/catalog.queries";
export const metadata = {
  title: "Search the collection",
  description: "Find a favourite in the ChinaShop catalog.",
};
export async function loadPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const query = parseCatalogQuery(searchParams);
  return loadCatalogListing({
    query,
    title: query.q ? `Results for “${query.q}”` : "What are you looking for?",
    description: query.q
      ? "A few things you might have been looking for."
      : "Search above or browse the collection below.",
    basePath: "/search",
  });
}
