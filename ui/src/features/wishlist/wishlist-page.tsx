import { LoadingSkeleton } from "@/components/ui/loading";
import Link from "@/components/ui/link";
import { useShopping } from "../cart/shopping-provider";
import { ProductCard } from "@/components/products/product-card";
import { Icon } from "@/components/ui/icon";
import styles from "@/components/products/products.module.css";

export function WishlistContents() {
  const {
    wishlist,
    wishlistReady,
    catalog,
    ready,
    pending,
    clearWishlist,
    toggleWishlist,
    user,
  } = useShopping();
  const products = wishlist.flatMap(
    (id) => catalog.find((product) => product.id === id) ?? [],
  );
  const missing = wishlist.filter(
    (id) => !catalog.some((product) => product.id === id),
  );
  if (!ready || !wishlistReady)
    return <LoadingSkeleton label="Finding your favourites…" kind="products" />;
  if (!wishlist.length)
    return (
      <div className="empty-state">
        <Icon name="heart" size={34} />
        <h2>Keep the good things close.</h2>
        <p>
          Tap the heart on anything you love. Your favourites will be waiting
          here, on this browser.
        </p>
        <Link href="/shop" className="button">
          Find your favourites <Icon name="arrow" size={16} />
        </Link>
      </div>
    );
  return (
    <>
      {missing.length > 0 && (
        <div role="status">
          <p className="small muted">
            Some saved products are no longer available.
          </p>
          <button
            className="text-button"
            disabled={pending}
            onClick={async () => {
              for (const id of missing) await toggleWishlist(id);
            }}
          >
            Remove unavailable favourites
          </button>
        </div>
      )}
      <div className={styles.grid}>
        {products.map((product) => (
          <ProductCard product={product} key={product.id} />
        ))}
      </div>
      <button
        className="text-button"
        disabled={pending}
        onClick={() => void clearWishlist()}
      >
        Clear wishlist
      </button>
      <p className="small muted" style={{ marginTop: 30 }}>
        {user
          ? "Saved to your account."
          : "Saved on this browser. No account needed."}
      </p>
    </>
  );
}
