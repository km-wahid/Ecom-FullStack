import type { AdminVariant } from "@/lib/api/contracts";
import { Field } from "@/components/forms/remote";
import { poishaToDecimal } from "@/lib/format/money";
import { localDateTime } from "./inputs";
export function VariantFields({
  variant,
  errors = {},
  initial = false,
}: {
  variant?: AdminVariant;
  errors?: Record<string, string>;
  initial?: boolean;
}) {
  const error = (name: string) =>
    errors[name] ?? (initial ? errors["variants.0." + name] : undefined);
  const money = (
    name: string,
    label: string,
    value: string | null | undefined,
    required = false,
  ) => (
    <Field
      key={name}
      name={name}
      label={label + " (৳)"}
      defaultValue={value ? poishaToDecimal(Number(value)) : ""}
      required={required}
      error={error(name)}
    />
  );
  return (
    <>
      <Field
        name="sku"
        label="SKU"
        required
        maxLength={100}
        defaultValue={variant?.sku}
        error={error("sku")}
      />
      <Field
        name="optionSignature"
        label="Option key"
        required
        maxLength={512}
        defaultValue={variant?.optionSignature ?? (initial ? "default" : "")}
        error={error("optionSignature")}
      />
      {money("price", "Regular price", variant?.price, true)}
      {money(
        "compareAtPrice",
        "Compare-at price (optional)",
        variant?.compareAtPrice,
      )}
      {money("costPrice", "Cost price (optional)", variant?.costPrice)}
      {money("salePrice", "Sale price (optional)", variant?.salePrice)}
      <Field
        name="saleStartsAt"
        label="Sale starts (local time, optional)"
        type="datetime-local"
        step="any"
        defaultValue={localDateTime(variant?.saleStartsAt ?? null)}
        error={error("saleStartsAt")}
      />
      <Field
        name="saleEndsAt"
        label="Sale ends (local time, optional)"
        type="datetime-local"
        step="any"
        defaultValue={localDateTime(variant?.saleEndsAt ?? null)}
        error={error("saleEndsAt")}
      />
      <Field
        name="minPurchaseQty"
        label="Minimum purchase quantity"
        type="number"
        required
        defaultValue={String(variant?.minPurchaseQty ?? 1)}
        error={error("minPurchaseQty")}
      />
      <Field
        name="lowStockThreshold"
        label="Low-stock threshold"
        type="number"
        defaultValue={String(variant?.lowStockThreshold ?? 0)}
        error={error("lowStockThreshold")}
      />
      <label>
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={variant?.isActive ?? true}
        />{" "}
        Active variant
      </label>
    </>
  );
}
