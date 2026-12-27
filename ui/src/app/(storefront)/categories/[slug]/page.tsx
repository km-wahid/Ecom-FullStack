import { notFound } from "@/routing/navigation";
import { loadCatalogListing } from "@/components/products/catalog-listing";
import {
  getCategoryBySlug,
  parseCatalogQuery,
} from "@/features/catalog/catalog.queries";
type Props = {
  params: Record<string, string>;
  searchParams: Record<string, string | string[] | undefined>;
};
export async function loadPage({ params, searchParams }: Props) {
  const category = await getCategoryBySlug(params.slug);
  if (!category) notFound();
  const query = {
    ...parseCatalogQuery(searchParams),
    category: category.slug,
  };
  return loadCatalogListing({
    query,
    title: category.name,
    description: category.description,
    basePath: `/categories/${category.slug}`,
    fixedCategory: category.slug,
  });
}
