import { LoadingSkeleton } from "@/components/ui/loading";
import { Icon } from "@/components/ui/icon";
import { displaySku } from "@/features/catalog/catalog.mapping";
import Link from "@/components/ui/link";
import { AnalyticsView } from "@/lib/analytics/provider";
import { useEffect, useState } from "react";
import { useShopping } from "@/features/cart/shopping-provider";
import { formatMoney } from "@/lib/format/money";
import styles from "./shopping.module.css";
export function CartContents({
  mini = false,
  onNavigate,
}: {
  mini?: boolean;
  onNavigate?: () => void;
}) {
  const {
    cart,
    lines,
    setQuantity,
    remove,
    refresh,
    ready,
    pending,
    quantityUpdate,
    error,
  } = useShopping();
  const [edit, setEdit] = useState<{ lineId: string; value: string } | null>(
    null,
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  if (!ready) return <LoadingSkeleton label="Opening your bag…" kind="list" />;
  if (!cart)
    return (
      <div className="empty-state">
        <h2>Your bag could not be loaded.</h2>
        <p>{error}</p>
        <button className="button" onClick={() => void refresh()}>
          Try again
        </button>
      </div>
    );
  if (!lines.length)
    return (
      <div className="empty-state">
        <h2>A little room for good things.</h2>
        <p>Your shopping bag is empty.</p>
        <Link href="/shop" className="button" onClick={onNavigate}>
          Explore the collection
        </Link>
      </div>
    );
  return (
    <div className={`${styles.cartLayout} ${mini ? styles.mini : ""}`}>
      <div className={styles.cartLines}>
        {!mini && (
          <AnalyticsView
            event={{
              name: "view_cart",
              items: lines.map((l) => ({
                id: String(l.productId),
                name: l.productName,
                pricePoisha: Number(l.unitPrice),
                quantity: l.quantity,
              })),
            }}
          />
        )}
        {lines.map((line) => {
          const isUpdating = quantityUpdate?.lineId === line.id;
          const blocked = pending && !isUpdating;
          const quantity = isUpdating ? quantityUpdate.quantity : line.quantity;
          const minimum = Math.max(1, line.minQuantity);
          const maximum = Math.min(
            line.availableQuantity,
            line.maxQuantity ?? line.availableQuantity,
          );
          const removesLine = quantity <= minimum || maximum < minimum;
          return (
            <article className={styles.cartLine} key={line.id}>
              <div className={styles.lineInfo}>
                <h2>
                  <Link
                    href={`/products/${line.productSlug}`}
                    onClick={onNavigate}
                  >
                    {line.productName}
                  </Link>
                </h2>
                <p>{displaySku(line.sku)}</p>
                <span>{formatMoney(line.unitPrice)}</span>
                {line.issue && (
                  <p role="status" className={styles.issue}>
                    {line.issue}
                  </p>
                )}
                <div className="quantity">
                  <button
                    aria-label={
                      removesLine
                        ? `Remove ${line.productName} from bag`
                        : `Decrease ${line.productName} quantity`
                    }
                    disabled={blocked || (removesLine && pending)}
                    onClick={() => {
                      if (removesLine)
                        void remove(
                          String(line.productId),
                          String(line.variantId),
                        );
                      else
                        void setQuantity(
                          line.productId,
                          line.variantId,
                          (current) => Math.min(current - 1, maximum),
                        );
                    }}
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <input
                    type="number"
                    aria-label={`${line.productName} quantity`}
                    value={edit?.lineId === line.id ? edit.value : quantity}
                    min={minimum}
                    max={maximum}
                    disabled={blocked || maximum < minimum}
                    onChange={(event) =>
                      setEdit({
                        lineId: line.id,
                        value: event.currentTarget.value,
                      })
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        event.currentTarget.blur();
                      }
                    }}
                    onBlur={() => {
                      if (edit?.lineId !== line.id) return;
                      setEdit(null);
                      void setQuantity(
                        line.productId,
                        line.variantId,
                        Number(edit.value),
                      );
                    }}
                  />
                  <button
                    aria-label={`Increase ${line.productName} quantity`}
                    disabled={
                      blocked || quantity >= maximum || maximum < minimum
                    }
                    onClick={() =>
                      void setQuantity(
                        line.productId,
                        line.variantId,
                        (current) => current + 1,
                      )
                    }
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </div>
              <div className={styles.lineEnd}>
                <strong>{formatMoney(line.lineTotal)}</strong>
              </div>
            </article>
          );
        })}
        <Link href="/shop" className="button quiet-action" onClick={onNavigate}>
          Continue exploring
        </Link>
      </div>
      <aside className={styles.summary} aria-label="Bag summary">
        <h2>Bag summary</h2>
        <div className={styles.summaryRow}>
          <span>Items subtotal</span>
          <strong>{formatMoney(cart.subtotal)}</strong>
        </div>
        <p className={styles.summaryNote}>
          Delivery and taxes are calculated in checkout. Adding items does not
          reserve stock.
        </p>
        {cart.canCheckout ? (
          <Link
            href="/checkout"
            className="button purchase-action"
            aria-disabled={!!quantityUpdate}
            onClick={(event) => {
              if (quantityUpdate) event.preventDefault();
              else onNavigate?.();
            }}
          >
            Continue to checkout
          </Link>
        ) : (
          <p role="status">Update the items marked above before checkout.</p>
        )}
        {mini && (
          <Link
            href="/cart"
            className="button button-secondary"
            onClick={onNavigate}
          >
            View shopping bag
          </Link>
        )}
      </aside>
    </div>
  );
}
