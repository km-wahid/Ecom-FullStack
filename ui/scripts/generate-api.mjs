import { readFileSync, writeFileSync } from "node:fs";
const spec = JSON.parse(readFileSync("openapi.json", "utf8"));
const schemas = spec.components.schemas;
const used = new Set();
const adminPaths =
  /^\/api\/v1\/admin\/(?:homepage\/hero\/\{slot\}|auth\/(?:login|session)|account\/profile|staff(?:\/.*)?|roles(?:\/.*)?|permissions|categories(?:\/.*)?|brands(?:\/.*)?|attributes(?:\/.*)?|orders(?:\/.*)?|inventory\/adjustments|products(?:\/.*)?)$/;
function type(s) {
  if (!s) return "undefined";
  if (s.$ref) {
    const name = s.$ref.split("/").pop();
    used.add(name);
    return name;
  }
  if (s.anyOf) return s.anyOf.map(type).join(" | ");
  if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(" | ");
  if ("const" in s) return JSON.stringify(s.const);
  if (Array.isArray(s.type))
    return s.type.map((t) => type({ ...s, type: t })).join(" | ");
  if (s.type === "null") return "null";
  if (s.format === "binary") return "File";
  if (s.type === "string") return "string";
  if (s.type === "integer" || s.type === "number") return "number";
  if (s.type === "boolean") return "boolean";
  if (s.type === "array") return `Array<${type(s.items)}>`;
  if (s.type === "object")
    return (
      "{ " +
      Object.entries(s.properties ?? {})
        .map(
          ([k, v]) =>
            `${JSON.stringify(k)}${s.required?.includes(k) ? "" : "?"}: ${type(v)}`,
        )
        .join("; ") +
      " }"
    );
  return "unknown";
}
const operations = {};
const responses = [];
const inputs = [];
for (const [path, methods] of Object.entries(spec.paths))
  for (const [method, op] of Object.entries(methods)) {
    if (
      !op.operationId ||
      (path.includes("/admin/") &&
        (!adminPaths.test(path) || path.includes("/relationships/")))
    )
      continue;
    const successes = Object.entries(op.responses)
      .filter(([code]) => code.startsWith("2"))
      .map(([, response]) => response);
    const successSchemas = successes
      .map((response) => response.content?.["application/json"]?.schema)
      .filter(Boolean);
    if (
      !successSchemas.length &&
      successes.some((response) => response.content)
    )
      continue;
    const schema =
      successSchemas.length > 1 ? { anyOf: successSchemas } : successSchemas[0];
    const encoding = op.requestBody?.content?.["multipart/form-data"]
      ? "multipart/form-data"
      : "application/json";
    const body = op.requestBody?.content?.[encoding]?.schema;
    responses.push(`${JSON.stringify(op.operationId)}: ${type(schema)}`);
    inputs.push(
      `${JSON.stringify(op.operationId)}: ${body ? type(body) : "undefined"}`,
    );
    operations[op.operationId] = {
      path,
      method: method.toUpperCase(),
      response: schema ?? null,
      request: body ?? null,
      encoding,
      guard: path.includes("/admin/") ? "admin" : "customer",
      permission: op["x-permission"] ?? null,
      superAdminOnly: op.tags?.includes("Staff and roles") && method !== "get",
    };
  }
const definitions = [];
for (const name of used)
  definitions.push(`export type ${name} = ${type(schemas[name])};`);
const subset = Object.fromEntries([...used].map((n) => [n, schemas[n]]));
writeFileSync(
  "src/lib/api/contracts.ts",
  "// Generated from openapi.json by scripts/generate-api.mjs.\n" +
    definitions.join("\n") +
    "\nexport type Responses = {\n" +
    responses.join(";\n") +
    "\n};\nexport type Inputs = {\n" +
    inputs.join(";\n") +
    "\n};\n",
);
writeFileSync(
  "src/lib/api/operations.json",
  JSON.stringify({ operations, schemas: subset }, null, 2) + "\n",
);
