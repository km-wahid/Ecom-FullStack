import { redirect } from "@/routing/navigation";
import { loadCatalogListing } from "@/components/products/catalog-listing";
import {
  parseCatalogQuery,
} from "@/features/catalog/catalog.queries";
export const metadata = {
  title: "Shop the collection",
  description:
    "Explore home, kitchen, everyday and tech finds from the ChinaShop collection.",
};
export async function loadPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const query = parseCatalogQuery(searchParams);
  if (query.collection) redirect(`/collections/${query.collection}`);
  return loadCatalogListing({
    query,
    title: "Good things, all in one place.",
    description: "Discover useful pieces and little favourites for every part of your day.",
  });
}
