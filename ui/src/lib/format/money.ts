const formatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});
export function formatMoney(poisha: number | string): string {
  if (
    typeof poisha === "number" &&
    (!Number.isSafeInteger(poisha) || poisha < 0)
  )
    throw new Error("Invalid money amount.");
  if (!/^\d+$/.test(String(poisha))) throw new Error("Invalid money amount.");
  const amount = BigInt(poisha),
    fraction = (amount % 100n).toString().padStart(2, "0").replace(/0+$/, "");
  return formatter.format(amount / 100n) + (fraction ? `.${fraction}` : "");
}

export function poishaToDecimal(poisha: number): string {
  if (!Number.isSafeInteger(poisha) || poisha < 0)
    throw new Error("Invalid money amount.");
  const value = BigInt(poisha),
    fraction = (value % 100n).toString().padStart(2, "0");
  return `${value / 100n}.${fraction}`;
}
