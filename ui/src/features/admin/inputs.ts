import { ApiError } from "../../lib/api/client.ts";
import type {
  VariantCreateInput,
  AdminVariant,
} from "../../lib/api/contracts.ts";
export function moneyInput(value: string, field: string): string {
  const input = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(input))
    throw new ApiError(422, "Check the amount.", {
      [field]:
        "Enter a nonnegative BDT amount with at most two decimal places.",
    });
  const [whole, fraction = ""] = input.split("."),
    poisha = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (poisha > BigInt(Number.MAX_SAFE_INTEGER))
    throw new ApiError(422, "Check the amount.", {
      [field]: "This amount exceeds the supported limit.",
    });
  return poisha.toString();
}
export function integerInput(
  value: string,
  field: string,
  minimum = 0,
): number {
  if (!/^-?\d+$/.test(value.trim()))
    throw new ApiError(422, "Check the quantity.", {
      [field]: "Enter a whole number.",
    });
  const n = Number(value);
  if (!Number.isInteger(n) || n < minimum || n > 2147483647)
    throw new ApiError(422, "Check the quantity.", {
      [field]: "Enter a whole number within the supported range.",
    });
  return n;
}
export function localDateTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return [
    date.getFullYear(),
    "-",
    String(date.getMonth() + 1).padStart(2, "0"),
    "-",
    String(date.getDate()).padStart(2, "0"),
    "T",
    String(date.getHours()).padStart(2, "0"),
    ":",
    String(date.getMinutes()).padStart(2, "0"),
    ":",
    String(date.getSeconds()).padStart(2, "0"),
    ".",
    String(date.getMilliseconds()).padStart(3, "0"),
  ].join("");
}
export function variantInput(
  form: FormData,
  original?: AdminVariant,
): VariantCreateInput {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const optionalMoney = (name: string) =>
    value(name) ? moneyInput(value(name), name) : null;
  const date = (name: string) => {
    if (!value(name)) return null;
    const previous =
      name === "saleStartsAt" ? original?.saleStartsAt : original?.saleEndsAt;
    if (previous && value(name) === localDateTime(previous)) return previous;
    const d = new Date(value(name));
    if (!Number.isFinite(d.getTime()))
      throw new ApiError(422, "Check the sale dates.", {
        [name]: "Enter a valid date and time.",
      });
    return d.toISOString();
  };
  return {
    sku: value("sku").toUpperCase(),
    optionSignature: value("optionSignature") || "default",
    price: moneyInput(value("price"), "price"),
    compareAtPrice: optionalMoney("compareAtPrice"),
    costPrice: optionalMoney("costPrice"),
    salePrice: optionalMoney("salePrice"),
    saleStartsAt: date("saleStartsAt"),
    saleEndsAt: date("saleEndsAt"),
    maxPurchaseQty: null,
    minPurchaseQty: integerInput(
      value("minPurchaseQty") || "1",
      "minPurchaseQty",
      1,
    ),
    lowStockThreshold: integerInput(
      value("lowStockThreshold") || "0",
      "lowStockThreshold",
    ),
    isActive: form.has("isActive"),
  };
}
export function reordered(
  ids: number[],
  index: number,
  direction: -1 | 1,
): number[] {
  const next = [...ids],
    target = index + direction;
  if (index < 0 || target < 0 || index >= ids.length || target >= ids.length)
    return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
export function uploadFields(form: FormData): FormData {
  const file = form.get("image");
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new ApiError(422, "Choose a JPEG, PNG or WebP image up to 5 MB.", {
      image: "Choose a JPEG, PNG or WebP image up to 5 MB.",
    });
  const result = new FormData();
  result.set("image", file);
  result.set("altText", String(form.get("altText") ?? "").trim());
  const variantId = String(form.get("variantId") ?? "").trim();
  if (variantId) result.set("variantId", variantId);
  return result;
}
