import { Allowed } from "./session";
import Link from "@/components/ui/link";
import type { AdminProduct, AdminVariant } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import { useAction, ActionStatus } from "@/components/forms/remote";
import { useAdmin } from "./session";
import { canUse } from "./permissions";
import { VariantFields } from "./variant-fields";
import { VariantOptions } from "./product-options";
import { variantInput } from "./inputs";
import { ConfirmButton } from "./primitives";
export function Variants({
  product,
  reload,
}: {
  product: AdminProduct;
  reload: () => Promise<void>;
}) {
  return (
    <section className="form-stack">
      <h2>Variants and stock</h2>
      {product.variants.map((v) => (
        <VariantEditor
          key={JSON.stringify(v)}
          product={product}
          variant={v}
          reload={reload}
        />
      ))}
      {product.variants.length < 100 && (
        <Allowed operation="post_admin_products_id_variants">
          <VariantEditor product={product} reload={reload} />
        </Allowed>
      )}
    </section>
  );
}
function VariantEditor({
  product,
  variant,
  reload,
}: {
  product: AdminProduct;
  variant?: AdminVariant;
  reload: () => Promise<void>;
}) {
  const action = useAction(),
    { admin } = useAdmin();
  return (
    <article className="panel form-stack">
      <h3>{variant ? variant.sku : "Add a variant"}</h3>
      {variant && (
        <>
          <p>
            Physical stock: {variant.stockQty} · Reserved: {variant.reservedQty}{" "}
            · Available: {variant.availableQty}
          </p>
          {canUse(admin, "post_admin_inventory_adjustments") && (
            <Link
              className="underlined-link"
              href={
                "/admin/inventory?product=" +
                product.id +
                "&variant=" +
                variant.id
              }
            >
              Adjust stock for {variant.sku}
            </Link>
          )}
        </>
      )}
      <Allowed
        operation={
          variant
            ? "patch_admin_products_id_variants_variantId"
            : "post_admin_products_id_variants"
        }
      >
        <form
          className="form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            void action.run(async () => {
              const body = variantInput(f, variant);
              if (variant)
                await api("patch_admin_products_id_variants_variantId", {
                  params: { id: product.id, variantId: variant.id },
                  body,
                });
              else
                await api("post_admin_products_id_variants", {
                  params: { id: product.id },
                  body,
                });
              await reload();
              form.reset();
              action.setMessage("Variant saved.");
            });
          }}
        >
          <VariantFields variant={variant} errors={action.fields} />
          <ActionStatus action={action} />
          <button className="button" disabled={action.busy}>
            {variant ? "Save variant" : "Add variant"}
          </button>
        </form>
      </Allowed>
      {variant && (
        <>
          <Allowed operation="delete_admin_products_id_variants_variantId">
            <ConfirmButton
              label={"Delete variant " + variant.sku}
              disabled={action.busy}
              onConfirm={() =>
                action.run(async () => {
                  await api("delete_admin_products_id_variants_variantId", {
                    params: { id: product.id, variantId: variant.id },
                  });
                  await reload();
                })
              }
            >
              Delete this variant? Reserved stock and publication constraints
              are checked by the API.
            </ConfirmButton>
          </Allowed>
          <Allowed operation="put_admin_products_id_variants_variantId_attributes">
            <VariantOptions
              key={JSON.stringify(product.attributes)}
              product={product}
              variant={variant}
              reload={reload}
            />
          </Allowed>
        </>
      )}
    </article>
  );
}
