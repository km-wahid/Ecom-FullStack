import { useState } from "react";
import { AnalyticsView } from "@/lib/analytics/provider";
import type { Product } from "@/features/catalog/catalog.types";
import { ProductGallery } from "./product-gallery";
import { PurchaseControls } from "./product-controls";
import styles from "./products.module.css";
export function ProductPresentation({
  product,
  category,
}: {
  product: Product;
  category: string;
}) {
  const [variant, setVariant] = useState("");
  const image =
    product.imageVariantIds?.findIndex((id) => id === variant) ?? -1;
  return (
    <div className={styles.detail}>
      <AnalyticsView
        event={{
          name: "view_item",
          items: [
            {
              id: product.id,
              name: product.name,
              pricePoisha: product.variants[0]?.price ?? 0,
              quantity: 1,
            },
          ],
        }}
      />
      <ProductGallery
        key={variant}
        product={product}
        initialIndex={Math.max(0, image)}
      />
      <section className={styles.detailContent}>
        <p className="eyebrow">{category}</p>
        <h1 className={styles.detailTitle}>{product.name}</h1>
        <p className={styles.description}>{product.description}</p>
        <PurchaseControls product={product} onVariantChange={setVariant} />
        <p className="small muted">
          Availability is checked by the store when you update your bag. No
          stock is reserved.
        </p>
      </section>
    </div>
  );
}
