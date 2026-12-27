import contract from "./operations.json" with { type: "json" };
import type { Responses } from "./contracts.ts";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function validateSchema(schema: unknown, value: unknown): boolean {
  if (!isRecord(schema)) return value === undefined;
  if (typeof schema.$ref === "string") {
    const name = schema.$ref.split("/").pop();
    const definitions: Record<string, unknown> = contract.schemas;
    return !!name && validateSchema(definitions[name], value);
  }
  if (Array.isArray(schema.anyOf))
    return schema.anyOf.some((s) => validateSchema(s, value));
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return false;
  if ("const" in schema && schema.const !== value) return false;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  if (value === null) return types.includes("null");
  if (types.includes("object")) {
    if (!isRecord(value)) return false;
    if (
      Array.isArray(schema.required) &&
      schema.required.some((k) => typeof k !== "string" || !(k in value))
    )
      return false;
    if (isRecord(schema.properties)) {
      for (const [key, child] of Object.entries(schema.properties)) {
        if (key in value && !validateSchema(child, value[key])) return false;
      }
    }
    return true;
  }
  if (schema.format === "binary")
    return typeof File !== "undefined" && value instanceof File;
  if (types.includes("array")) {
    if (
      !Array.isArray(value) ||
      !value.every((v) => validateSchema(schema.items, v))
    )
      return false;
    if (typeof schema.minItems === "number" && value.length < schema.minItems)
      return false;
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems)
      return false;
    if (
      schema.uniqueItems &&
      new Set(value.map((v) => JSON.stringify(v))).size !== value.length
    )
      return false;
    return true;
  }
  if (types.includes("string")) {
    return (
      typeof value === "string" &&
      (schema.format !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) &&
      (schema.format !== "uuid" ||
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          value,
        )) &&
      (schema.format !== "date-time" || Number.isFinite(Date.parse(value))) &&
      (typeof schema.minLength !== "number" ||
        value.length >= schema.minLength) &&
      (typeof schema.maxLength !== "number" ||
        value.length <= schema.maxLength) &&
      (typeof schema.pattern !== "string" ||
        new RegExp(schema.pattern).test(value))
    );
  }
  if (types.includes("integer") || types.includes("number")) {
    return (
      typeof value === "number" &&
      Number.isFinite(value) &&
      (!types.includes("integer") || Number.isSafeInteger(value)) &&
      (typeof schema.minimum !== "number" || value >= schema.minimum) &&
      (typeof schema.maximum !== "number" || value <= schema.maximum)
    );
  }
  if (types.includes("boolean")) return typeof value === "boolean";
  return true;
}
export function isResponse<K extends keyof Responses>(
  operation: K,
  value: unknown,
): value is Responses[K] {
  return validateSchema(contract.operations[operation].response, value);
}

export function requestFields(
  schema: unknown,
  value: unknown,
  prefix = "",
): Record<string, string> {
  if (validateSchema(schema, value)) return {};
  if (isRecord(schema) && typeof schema.$ref === "string") {
    const definitions: Record<string, unknown> = contract.schemas;
    return requestFields(
      definitions[schema.$ref.split("/").pop() ?? ""],
      value,
      prefix,
    );
  }
  if (isRecord(schema) && isRecord(schema.properties) && isRecord(value)) {
    const fields: Record<string, string> = {};
    for (const [key, child] of Object.entries(schema.properties)) {
      if (
        key in value ||
        (Array.isArray(schema.required) && schema.required.includes(key))
      )
        Object.assign(
          fields,
          requestFields(child, value[key], prefix ? `${prefix}.${key}` : key),
        );
    }
    return fields;
  }
  return prefix
    ? { [prefix]: "Please check this value and its required format." }
    : {};
}
