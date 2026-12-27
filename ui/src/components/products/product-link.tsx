import Link from "@/components/ui/link";
import type { ReactNode } from "react";
import type { Product } from "@/features/catalog/catalog.types";
import { track } from "@/lib/analytics/track";
export function ProductLink({
  product,
  children,
  label,
}: {
  product: Product;
  children: ReactNode;
  label?: string;
}) {
  return (
    <Link
      href={`/products/${product.slug}`}
      aria-label={label}
      onClick={() =>
        track({
          name: "select_item",
          items: [
            {
              id: product.id,
              name: product.name,
              pricePoisha: product.variants[0]?.price ?? 0,
              quantity: 1,
            },
          ],
        })
      }
    >
      {children}
    </Link>
  );
}
