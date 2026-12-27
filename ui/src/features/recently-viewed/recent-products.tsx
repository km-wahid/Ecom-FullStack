import { useEffect } from "react";
import { useShopping } from "../cart/shopping-provider";
import { ProductCard } from "@/components/products/product-card";
import styles from "@/components/products/products.module.css";

export function RecordProductView({ id }: { id: string }) {
  const { ready, recordView } = useShopping();
  useEffect(() => {
    if (ready) recordView(id);
  }, [ready, id, recordView]);
  return null;
}

export function RecentProducts({ exclude }: { exclude?: string }) {
  const { recent, catalog, clearRecent, ready } = useShopping();
  const products = recent
    .filter((id) => id !== exclude)
    .flatMap((id) => catalog.find((product) => product.id === id) ?? [])
    .slice(0, 4);
  if (!ready || !products.length) return null;
  return (
    <section className="section container">
      <div className="section-heading">
        <div>
          <p className="eyebrow">A second look</p>
          <h2>Recently viewed</h2>
        </div>
        <button className="text-button" onClick={clearRecent}>
          Clear history
        </button>
      </div>
      <div className={styles.grid}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
