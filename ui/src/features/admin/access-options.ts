"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api/client";
import { getAccessOptions, type AccessOptions } from "./access.queries";

export function useAccessOptions(scope: "roles" | "permissions" | null) {
  const version = useRef(0);
  const [state, setState] = useState<{
    scope: typeof scope;
    data: AccessOptions | null;
    error: string;
  }>({ scope: null, data: null, error: "" });
  const reload = useCallback(
    (signal?: AbortSignal) => {
      const current = ++version.current;
      if (!scope) return Promise.resolve();
      return getAccessOptions(scope, signal)
        .then((data) => {
          if (current === version.current && !signal?.aborted)
            setState({ scope, data, error: "" });
        })
        .catch((e: unknown) => {
          if (current === version.current && !signal?.aborted)
            setState({ scope, data: null, error: errorMessage(e) });
        });
    },
    [scope],
  );
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);
  const data = state.scope === scope ? state.data : null;
  const error = state.scope === scope ? state.error : "";
  return { data, error, loading: !!scope && !data && !error, reload };
}
