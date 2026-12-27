import Link from "@/components/ui/link";
import { notFound } from "@/routing/navigation";
import {
  getCategoryBySlug,
  getProductBySlug,
} from "@/features/catalog/catalog.queries";
import { api } from "@/lib/api/client";
import { mapProduct } from "@/features/catalog/catalog.mapping";
import { ProductPresentation } from "@/components/products/product-presentation";
import { ProductCard } from "@/components/products/product-card";
import { ProductReviews } from "@/features/reviews/product-reviews";
import {
  RecentProducts,
  RecordProductView,
} from "@/features/recently-viewed/recent-products";
import styles from "@/components/products/products.module.css";
type Props = { params: Record<string, string> };
export async function loadPage({ params }: Props) {
  const { slug } = params,
    product = await getProductBySlug(slug);
  if (!product) notFound();
  const [category, related, together] = await Promise.all([
    getCategoryBySlug(product.category),
    api("get_products_slug_recommendations", { params: { slug } }),
    api("get_products_slug_frequently_bought_together", { params: { slug } }),
  ]);
  return (
    <>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <Link href={`/categories/${product.category}`}>{category?.name}</Link>
          <span aria-current="page">{product.name}</span>
        </nav>
        <ProductPresentation
          product={product}
          category={category?.name ?? product.category}
        />
      </div>
      <RecordProductView id={product.id} />
      {[
        { title: "You might also like", products: related.data.products },
        {
          title: "Frequently bought together",
          products: together.data.products,
        },
      ].map(
        (group) =>
          group.products.length > 0 && (
            <section className="container section" key={group.title}>
              <div className="section-heading">
                <h2>{group.title}</h2>
              </div>
              <div className={styles.grid}>
                {group.products.map((p) => (
                  <ProductCard product={mapProduct(p)} key={p.id} />
                ))}
              </div>
            </section>
          ),
      )}
      <ProductReviews slug={slug} />
      <RecentProducts exclude={product.id} />
    </>
  );
}
