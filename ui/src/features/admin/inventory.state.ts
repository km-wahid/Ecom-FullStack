import type { InventoryAdjustmentInput } from "../../lib/api/contracts.ts";
import { ApiError } from "../../lib/api/client.ts";
import { isRecord } from "../../lib/api/validate.ts";
import { integerInput } from "./inputs.ts";
export type AdjustmentState = {
  attempt: InventoryAdjustmentInput | null;
  invalid: boolean;
};
export function adjustmentInput(
  variantId: string,
  quantity: string,
  note: string,
  key: string,
): InventoryAdjustmentInput {
  const changeQty = integerInput(quantity, "changeQty", -2147483647);
  if (changeQty === 0)
    throw new ApiError(422, "Enter a nonzero adjustment.", {
      changeQty:
        "Use a positive number to add stock or a negative number to remove stock.",
    });
  if (!note.trim() || note.trim().length > 1000)
    throw new ApiError(422, "Enter an adjustment note.", {
      note: "Explain why stock is being changed, using up to 1000 characters.",
    });
  return {
    variantId: integerInput(variantId, "variantId", 1),
    changeQty,
    note: note.trim(),
    operationKey: key,
  };
}
export function parseAdjustmentState(value: unknown): AdjustmentState {
  if (value === null) return { attempt: null, invalid: false };
  if (!isRecord(value)) return { attempt: null, invalid: true };
  if (value.attempt === null && value.invalid === false)
    return { attempt: null, invalid: false };
  const attempt = value.attempt;
  if (
    !isRecord(attempt) ||
    typeof attempt.operationKey !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      attempt.operationKey,
    ) ||
    typeof attempt.variantId !== "number" ||
    typeof attempt.changeQty !== "number" ||
    typeof attempt.note !== "string"
  )
    return { attempt: null, invalid: true };
  try {
    return {
      attempt: adjustmentInput(
        String(attempt.variantId),
        String(attempt.changeQty),
        attempt.note,
        attempt.operationKey,
      ),
      invalid: false,
    };
  } catch {
    return { attempt: null, invalid: true };
  }
}
