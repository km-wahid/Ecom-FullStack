import type { CartLine, Product } from "../catalog/catalog.types";

export function parseCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const lines: CartLine[] = [];
  for (const item of value.slice(0, 100)) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("productId" in item) ||
      !("variantId" in item) ||
      !("quantity" in item)
    )
      continue;
    if (
      typeof item.productId !== "string" ||
      typeof item.variantId !== "string" ||
      !Number.isSafeInteger(item.quantity) ||
      typeof item.quantity !== "number" ||
      item.quantity < 1 ||
      item.quantity > 999
    )
      continue;
    const existing = lines.find(
      (line) =>
        line.productId === item.productId && line.variantId === item.variantId,
    );
    if (existing)
      existing.quantity = Math.min(999, existing.quantity + item.quantity);
    else
      lines.push({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      });
  }
  return lines;
}

export function parseIds(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (id): id is string => typeof id === "string" && id.length < 150,
          ),
        ),
      ].slice(0, 100)
    : [];
}

export function reconcileCart(
  lines: CartLine[],
  catalog: Product[],
): CartLine[] {
  return lines.map((line) => {
    const variant = catalog
      .find((product) => product.id === line.productId)
      ?.variants.find((item) => item.id === line.variantId);
    return variant && variant.stock > 0
      ? {
          ...line,
          quantity: Math.min(
            line.quantity,
            variant.stock,
            variant.purchaseLimit,
          ),
        }
      : line;
  });
}

export function addCartLine(
  lines: CartLine[],
  added: CartLine,
  maximum: number,
): CartLine[] {
  if (
    !Number.isSafeInteger(added.quantity) ||
    added.quantity < 1 ||
    maximum < 1
  )
    return lines;
  const existing = lines.find(
    (line) =>
      line.productId === added.productId && line.variantId === added.variantId,
  );
  if (!existing)
    return [
      ...lines,
      { ...added, quantity: Math.min(added.quantity, maximum) },
    ];
  return lines.map((line) =>
    line === existing
      ? { ...line, quantity: Math.min(line.quantity + added.quantity, maximum) }
      : line,
  );
}
