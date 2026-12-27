export type CheckoutDetails = {
  name: string;
  phone: string;
  email: string;
  alternatePhone?: string;
  address: string;
  instructions: string;
  landmark?: string;
};
export const emptyDetails: CheckoutDetails = {
  name: "",
  phone: "",
  email: "",
  alternatePhone: "",
  address: "",
  instructions: "",
  landmark: "",
};
export type CheckoutErrors = Partial<Record<keyof CheckoutDetails, string>>;

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s()-]/g, "");
}

export function validateCheckout(details: CheckoutDetails): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (details.name.trim().length < 2)
    errors.name = "Please enter your full name.";
  if (!/^(?:\+8801|8801|01)[3-9]\d{8}$/.test(normalizePhone(details.phone)))
    errors.phone =
      "Use a Bangladesh mobile number, such as 01712 345678 or +8801712345678.";
  if (details.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email))
    errors.email = "Please enter a valid email address.";
  if (details.alternatePhone?.trim()) {
    const alternate = canonicalPhone(details.alternatePhone);
    if (!/^\+8801[3-9]\d{8}$/.test(alternate))
      errors.alternatePhone = "Enter a valid Bangladesh mobile number.";
    else if (alternate === canonicalPhone(details.phone))
      errors.alternatePhone = "Use a different phone number.";
  }
  if (details.address.trim().length < 10)
    errors.address = "Add your house, road and area so your address is clear.";
  return errors;
}

export function parseCheckout(value: unknown): CheckoutDetails {
  if (typeof value !== "object" || !value) return { ...emptyDetails };
  const result = { ...emptyDetails };
  for (const key of Object.keys(result) as (keyof CheckoutDetails)[]) {
    if (key in value && typeof value[key as keyof typeof value] === "string")
      result[key] = String(value[key as keyof typeof value]).slice(0, 1000);
  }
  return result;
}

export function canonicalPhone(value: string): string {
  const normalized = normalizePhone(value);
  if (/^01[3-9]\d{8}$/.test(normalized)) return `+88${normalized}`;
  if (/^8801[3-9]\d{8}$/.test(normalized)) return `+${normalized}`;
  return normalized;
}
