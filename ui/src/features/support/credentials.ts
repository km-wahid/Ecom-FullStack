import { createBrowserStore } from "@/lib/browser-store";
import { isRecord } from "@/lib/api/validate";
export const credentials = createBrowserStore<Record<string, string>>(
  "chinashop-support-session",
  {},
  (value) => {
    if (!isRecord(value)) return {};
    const result: Record<string, string> = {};
    for (const [id, token] of Object.entries(value).slice(-20))
      if (
        /^[0-9a-f-]{36}$/i.test(id) &&
        typeof token === "string" &&
        /^[a-f0-9]{64}$/.test(token)
      )
        result[id] = token;
    return result;
  },
  "sessionStorage",
);
