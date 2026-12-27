import Link from "@/components/ui/link";
import { getCollections } from "@/features/catalog/catalog.queries";
export const metadata = {
  title: "Collections",
  description: "Explore curated ChinaShop collections.",
};
export async function loadPage() {
  const collections = await getCollections();
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>Collections</h1>
      </header>
      <div className="link-grid">
        {collections.map((c) => (
          <Link className="panel" href={`/collections/${c.slug}`} key={c.id}>
            <h2>{c.name}</h2>
            <p>{c.description}</p>
          </Link>
        ))}
      </div>
      {!collections.length && (
        <p>
          No collections are available yet.{" "}
          <Link href="/shop">Browse products</Link>
        </p>
      )}
    </div>
  );
}
