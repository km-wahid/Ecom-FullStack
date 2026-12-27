import type { AdminProduct, AdminVariant } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import { ActionStatus, useAction } from "@/components/forms/remote";
import type { CatalogOptions } from "./options";
export function ProductOptions({
  product,
  options,
  reload,
}: {
  product: AdminProduct;
  options: CatalogOptions;
  reload: () => Promise<void>;
}) {
  const action = useAction();
  return (
    <form
      className="panel form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void action.run(async () => {
          await api("put_admin_products_id_attributes", {
            params: { id: product.id },
            body: { valueIds: f.getAll("valueId").map(Number) },
          });
          await reload();
          action.setMessage("Product options saved.");
        });
      }}
    >
      <h2>Allowed product options</h2>
      <p>
        Select the values this product supports. The API prevents removing
        values still used by variants.
      </p>
      {options.attributes.map((a) => (
        <fieldset key={a.id}>
          <legend>{a.name}</legend>
          <div className="actions">
            {a.values.map((v) => (
              <label key={v.id}>
                <input
                  type="checkbox"
                  name="valueId"
                  value={v.id}
                  defaultChecked={product.attributes.some(
                    (selected) => selected.valueId === v.id,
                  )}
                />{" "}
                {v.value}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      {!options.attributes.length && (
        <p>Create attributes and values in the Attributes section first.</p>
      )}
      <ActionStatus action={action} />
      <button className="button" disabled={action.busy}>
        Save allowed options
      </button>
    </form>
  );
}
export function VariantOptions({
  product,
  variant,
  reload,
}: {
  product: AdminProduct;
  variant: AdminVariant;
  reload: () => Promise<void>;
}) {
  const action = useAction(),
    groups = [
      ...new Map(
        product.attributes.map((a) => [a.attributeId, a.name]),
      ).entries(),
    ];
  return (
    <form
      className="form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void action.run(async () => {
          await api("put_admin_products_id_variants_variantId_attributes", {
            params: { id: product.id, variantId: variant.id },
            body: {
              valueIds: f
                .getAll("valueId")
                .filter((v) => v !== "")
                .map(Number),
            },
          });
          await reload();
        });
      }}
    >
      <h3>Variant attribute choices</h3>
      {groups.map(([id, name]) => (
        <label className="field" key={id}>
          {name}
          <select
            name="valueId"
            defaultValue={
              variant.attributes.find((v) => v.attributeId === id)?.valueId ??
              ""
            }
          >
            <option value="">No value selected</option>
            {product.attributes
              .filter((v) => v.attributeId === id)
              .map((v) => (
                <option value={v.valueId} key={v.valueId}>
                  {v.value}
                </option>
              ))}
          </select>
        </label>
      ))}
      <ActionStatus action={action} />
      <button className="button button-secondary" disabled={action.busy}>
        Save variant choices
      </button>
    </form>
  );
}
