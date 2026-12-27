import { notFound } from '@/routing/navigation'
import { getCollectionBySlug, parseCatalogQuery } from '@/features/catalog/catalog.queries'
import { loadCatalogListing } from '@/components/products/catalog-listing'

export async function loadPage({
  params,
  searchParams,
}: {
  params: Record<string, string>
  searchParams: Record<string, string | string[] | undefined>
}) {
  const collection = await getCollectionBySlug(params.slug)
  if (!collection) notFound()
  return loadCatalogListing({
    query: { ...parseCatalogQuery(searchParams), collection: collection.slug },
    title: collection.name,
    description: collection.description ?? '',
    basePath: '/collections/' + collection.slug,
  })
}
