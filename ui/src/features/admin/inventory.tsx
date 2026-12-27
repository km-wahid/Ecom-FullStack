import { LoadingIndicator } from "@/components/ui/loading";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "@/routing/navigation";
import Link from "@/components/ui/link";
import type { AdminProduct, InventoryMovement } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import { createBrowserStore } from "@/lib/browser-store";
import {
  Field,
  ActionStatus,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { useAdmin, AdminAccess } from "./session";
import { canUse, validId } from "./permissions";
import { ProductList } from "./product-list";
import { ConfirmButton } from "./primitives";
import {
  adjustmentInput,
  parseAdjustmentState,
  type AdjustmentState,
} from "./inventory.state";
export function Inventory() {
  return (
    <AdminAccess operation="post_admin_inventory_adjustments">
      <InventoryContents />
    </AdminAccess>
  );
}
function InventoryContents() {
  const { admin } = useAdmin(),
    search = useSearchParams(),
    product = search.get("product") ?? "";
  return (
    <div className="form-stack">
      <header className="page-heading">
        <h1>Inventory adjustments</h1>
        <p>
          Stock changes are recorded by the API. Reservations cannot be edited
          here.
        </p>
      </header>
      {canUse(admin, "get_admin_products") ? (
        validId(product) ? (
          <ProductInventory
            id={product}
            variant={search.get("variant") ?? ""}
          />
        ) : (
          <>
            <StockAdjustment />
            <ProductList inventory />
          </>
        )
      ) : (
        <>
          <p>
            Your account can adjust stock but cannot browse the catalog. Enter
            the variant reference supplied by an authorized catalog manager.
          </p>
          <StockAdjustment />
        </>
      )}
    </div>
  );
}
function ProductInventory({ id, variant }: { id: string; variant: string }) {
  const resource = useResource("get_admin_products_id", { id }),
    product = resource.data?.data.product;
  return (
    <div className="form-stack">
      <Link href="/admin/inventory">Choose another product</Link>
      <LoadStatus
        {...resource}
        label="Loading stock details…"
        skeleton="detail"
      />
      {product && (
        <>
          <h2>{product.name}</h2>
          <div className="link-grid">
            {product.variants.map((v) => (
              <article key={v.id} className="panel">
                <h3>{v.sku}</h3>
                <p>
                  Physical: {v.stockQty} · Reserved: {v.reservedQty} ·
                  Available: {v.availableQty}
                </p>
                <p>{v.isActive ? "Active" : "Inactive"} variant</p>
              </article>
            ))}
          </div>
          <StockAdjustment
            product={product}
            defaultVariant={variant}
            reload={resource.reload}
          />
        </>
      )}
    </div>
  );
}
function StockAdjustment({
  product,
  defaultVariant = "",
  reload,
}: {
  product?: AdminProduct;
  defaultVariant?: string;
  reload?: () => Promise<void>;
}) {
  const { admin } = useAdmin(),
    action = useAction(),
    [receipt, setReceipt] = useState<InventoryMovement | null>(null);
  const store = useMemo(
    () =>
      createBrowserStore<AdjustmentState>(
        "chinashop-admin-adjustment-v1-" + admin?.id,
        { attempt: null, invalid: false },
        parseAdjustmentState,
        "sessionStorage",
      ),
    [admin?.id],
  );
  const saved = useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      store.getServerSnapshot,
    ),
    attempt = saved.value.attempt;
  async function submit(payload: NonNullable<AdjustmentState["attempt"]>) {
    const result = await api("post_admin_inventory_adjustments", {
      body: payload,
    });
    setReceipt(result.data.movement);
    store.update(() => ({ attempt: null, invalid: false }));
    if (reload) await reload();
  }
  if (!saved.ready)
    return <LoadingIndicator label="Checking pending adjustments…" />;
  return (
    <section className="panel form-stack">
      <h2>Record a stock change</h2>
      {!saved.storageAvailable && (
        <p role="status">
          Browser storage is unavailable. This attempt can only be retried
          during this visit; reconcile stock before restarting the page.
        </p>
      )}
      {saved.value.invalid ? (
        <>
          <p role="alert">
            The saved adjustment could not be restored. Check current stock and
            previous records before starting a new adjustment.
          </p>
          <ConfirmButton
            label="Clear invalid saved attempt"
            onConfirm={async () => {
              store.update(() => ({ attempt: null, invalid: false }));
            }}
          >
            Only clear this saved attempt after checking stock. Clearing local
            data does not reverse a stock adjustment.
          </ConfirmButton>
        </>
      ) : attempt ? (
        <>
          <h3>Pending adjustment</h3>
          <p>
            Variant reference: {attempt.variantId} · Change:{" "}
            {attempt.changeQty > 0 ? "+" : ""}
            {attempt.changeQty}
          </p>
          <p>{attempt.note}</p>
          <p>
            Operation reference: <code>{attempt.operationKey}</code>
          </p>
          <p>
            The outcome is unconfirmed until the API returns a movement. Retry
            this exact adjustment using its saved operation reference.
          </p>
          <ActionStatus
            action={action}
            pendingLabel="Recording stock adjustment…"
          />
          <button
            className="button"
            disabled={action.busy}
            onClick={() => void action.run(() => submit(attempt))}
          >
            Retry same adjustment
          </button>
          <ConfirmButton
            label="Discard saved attempt"
            disabled={action.busy}
            onConfirm={async () => {
              store.update(() => ({ attempt: null, invalid: false }));
            }}
          >
            Discard only after reconciling stock. This does not undo a possibly
            applied adjustment. Starting again creates a different operation
            reference.
          </ConfirmButton>
        </>
      ) : receipt ? (
        <>
          <h3>Adjustment recorded</h3>
          <p>
            Movement {receipt.id} · Variant {receipt.variantId} · Change{" "}
            {receipt.changeQty > 0 ? "+" : ""}
            {receipt.changeQty}
          </p>
          <p>{receipt.note}</p>
          <p>
            Operation reference: <code>{receipt.operationKey}</code>
          </p>
          <button
            className="button button-secondary"
            onClick={() => setReceipt(null)}
          >
            Start another adjustment
          </button>
        </>
      ) : (
        <form
          className="form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action.run(async () => {
              const payload = adjustmentInput(
                text(f, "variantId"),
                text(f, "changeQty"),
                text(f, "note"),
                crypto.randomUUID(),
              );
              store.update(() => ({ attempt: payload, invalid: false }));
              await submit(payload);
            });
          }}
        >
          {product ? (
            <label className="field">
              Variant
              <select
                name="variantId"
                defaultValue={
                  product.variants.some((v) => String(v.id) === defaultVariant)
                    ? defaultVariant
                    : ""
                }
                required
              >
                <option value="">Choose a variant</option>
                {product.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.sku} — physical stock {v.stockQty}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <Field
              name="variantId"
              label="Variant reference"
              type="number"
              required
              error={action.fields.variantId}
            />
          )}
          <Field
            name="changeQty"
            label="Quantity change (+ to add, − to remove)"
            type="number"
            required
            error={action.fields.changeQty}
          />
          <Field
            name="note"
            label="Reason for adjustment"
            required
            maxLength={1000}
            error={action.fields.note}
          />
          <ActionStatus
            action={action}
            pendingLabel="Recording stock adjustment…"
          />
          <button
            className="button"
            disabled={action.busy || (!!product && !product.variants.length)}
          >
            Record adjustment
          </button>
        </form>
      )}
    </section>
  );
}
