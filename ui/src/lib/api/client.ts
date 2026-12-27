import contract from "./operations.json" with { type: "json" };
import type { Inputs, Responses } from "./contracts.ts";
import {
  isRecord,
  isResponse,
  validateSchema,
  requestFields,
} from "./validate.ts";

type Guard = "customer" | "admin";
const sessionListeners: Record<Guard, Set<() => void>> = {
  customer: new Set(),
  admin: new Set(),
};
export function onSessionExpired(
  listener: () => void,
  guard: Guard = "customer",
) {
  sessionListeners[guard].add(listener);
  return () => {
    sessionListeners[guard].delete(listener);
  };
}

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  retryAfter?: string;
  constructor(
    status: number,
    message: string,
    fields: Record<string, string> = {},
    retryAfter?: string,
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.retryAfter = retryAfter;
  }
}
export function responseError(
  status: number,
  value: unknown,
  retryAfter?: string,
): ApiError {
  const fields: Record<string, string> = {};
  let message =
    status === 401
      ? "Please sign in to continue."
      : status === 429
        ? "Too many requests. Please wait before trying again."
        : "The store could not complete this request. Please try again.";
  if (isRecord(value)) {
    if (
      isRecord(value.error) &&
      typeof value.error.message === "string" &&
      status < 500
    )
      message = value.error.message;
    if (Array.isArray(value.errors) && status === 422) {
      for (const error of value.errors)
        if (
          isRecord(error) &&
          typeof error.field === "string" &&
          typeof error.message === "string"
        )
          fields[error.field] = error.message;
      message = "Please check the highlighted fields.";
    }
  }
  return new ApiError(status, message, fields, retryAfter);
}
let csrf: Promise<string> | undefined;
export function resetCsrf() {
  csrf = undefined;
}
async function csrfToken(): Promise<string> {
  if (!csrf)
    csrf = api("get_auth_csrf_token")
      .then((r) => r.data.csrfToken)
      .catch((error) => {
        csrf = undefined;
        throw error;
      });
  return csrf;
}
type Options<K extends keyof Responses> = {
  params?: Record<string, string | number>;
  query?: URLSearchParams;
  body?: Inputs[K];
  ticketToken?: string;
  orderToken?: string;
  signal?: AbortSignal;
  form?: FormData;
};
export async function api<K extends keyof Responses>(
  operation: K,
  options: Options<K> = {},
): Promise<Responses[K]> {
  const definition = contract.operations[operation];
  let path: string = definition.path;
  for (const [key, value] of Object.entries(options.params ?? {}))
    path = path.replace(`{${key}}`, encodeURIComponent(String(value)));
  if (path.includes("{")) throw new Error("Missing API path parameter.");
  if (options.query?.size) path += `?${options.query}`;
  const headers = new Headers({ Accept: "application/json" });
  if (definition.method !== "GET") {
    if (typeof window === "undefined")
      throw new Error("Session writes must originate in the browser.");
    headers.set("X-CSRF-TOKEN", await csrfToken());
  }
  if (options.form) {
    if (
      definition.encoding !== "multipart/form-data" ||
      options.body !== undefined
    )
      throw new Error("Unexpected multipart request.");
    const fields: Record<string, unknown> = {};
    for (const [key, value] of options.form)
      fields[key] =
        key === "variantId" ? (value === "" ? null : Number(value)) : value;
    if (!validateSchema(definition.request, fields))
      throw new ApiError(
        422,
        "Please check the upload fields.",
        requestFields(definition.request, fields),
      );
  }
  if (options.body !== undefined) {
    if (!validateSchema(definition.request, options.body))
      throw new ApiError(
        422,
        "Please check the entered values.",
        requestFields(definition.request, options.body),
      );
    headers.set("Content-Type", "application/json");
  }
  if (options.orderToken) headers.set("X-Order-Token", options.orderToken);
  if (options.ticketToken) headers.set("X-Ticket-Token", options.ticketToken);
  options.signal?.throwIfAborted();
  const origin =
    typeof window === "undefined"
      ? (process.env.API_ORIGIN ?? "http://localhost:3000")
      : "";
  let response: Response;
  try {
    response = await fetch(`${origin}${path}`, {
      method: definition.method,
      headers,
      credentials: "include",
      cache: "no-store",
      body:
        options.form ??
        (options.body === undefined ? undefined : JSON.stringify(options.body)),
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(15000)])
        : AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      0,
      "Cannot reach the store. Check your connection and try again.",
    );
  }
  const value: unknown =
    response.status === 204
      ? undefined
      : await response.json().catch(() => undefined);
  options.signal?.throwIfAborted();
  if (!response.ok) {
    if (
      response.status === 401 &&
      operation !== "post_auth_login" &&
      operation !== "post_auth_signup" &&
      operation !== "post_admin_auth_login"
    )
      for (const listener of sessionListeners[
        definition.guard === "admin" ? "admin" : "customer"
      ]) {
        try {
          listener();
        } catch {}
      }
    if (response.status === 401 || response.status === 403) resetCsrf();
    throw responseError(
      response.status,
      value,
      response.headers.get("Retry-After") ?? undefined,
    );
  }
  if (!isResponse(operation, value))
    throw new ApiError(
      502,
      "The store returned an unexpected response. Please try again.",
    );
  if (
    operation === "post_auth_login" ||
    operation === "post_auth_signup" ||
    operation === "delete_auth_session" ||
    operation === "post_admin_auth_login" ||
    operation === "delete_admin_auth_session"
  )
    resetCsrf();
  return value;
}
export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}
