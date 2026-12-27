import {
  useCallback,
  useEffect,
  useMemo,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError, errorMessage } from "@/lib/api/client";
import { retryAfterDeadline } from "@/lib/api/retry-after";
import type { Responses } from "@/lib/api/contracts";
import Link from "@/components/ui/link";
import { Icon } from "@/components/ui/icon";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  LoadingIndicator,
  LoadingSkeleton,
  ProgressBar,
  type SkeletonKind,
} from "@/components/ui/loading";
export function useResource<K extends keyof Responses>(
  operation: K,
  params?: Record<string, string | number>,
  query?: string,
  ticketToken?: string,
  orderToken?: string,
) {
  const key = JSON.stringify(params ?? {}),
    requestKey = JSON.stringify([
      operation,
      key,
      query,
      ticketToken,
      orderToken,
    ]),
    version = useRef(0);
  const [state, setState] = useState<{
    key: string;
    data: Responses[K] | null;
    error: string;
    pending: boolean;
  }>({ key: "", data: null, error: "", pending: false });
  const paths = useMemo(() => {
    const parsed: unknown = JSON.parse(key);
    const result: Record<string, string | number> = {};
    if (parsed && typeof parsed === "object")
      for (const [k, v] of Object.entries(parsed))
        if (typeof v === "string" || typeof v === "number") result[k] = v;
    return result;
  }, [key]);
  const load = useCallback(
    (signal?: AbortSignal) => {
      const current = ++version.current;
      return api(operation, {
        params: paths,
        query: new URLSearchParams(query),
        ticketToken,
        orderToken,
        signal,
      })
        .then((result) => {
          if (current === version.current && !signal?.aborted)
            setState({
              key: requestKey,
              data: result,
              error: "",
              pending: false,
            });
        })
        .catch((e) => {
          if (current === version.current && !signal?.aborted)
            setState({
              key: requestKey,
              data: null,
              error: errorMessage(e),
              pending: false,
            });
        });
    },
    [operation, paths, query, ticketToken, orderToken, requestKey],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  const reload = useCallback(() => {
    setState((current) => ({ ...current, pending: true }));
    return load();
  }, [load]);
  return {
    data: state.key === requestKey ? state.data : null,
    error: state.key === requestKey ? state.error : "",
    loading: state.key !== requestKey || state.pending,
    reload,
  };
}

export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [fields, setFields] = useState<Record<string, string>>({}),
    [message, setMessage] = useState("");
  const lock = useRef(false);
  const retryUntil = useRef(0);
  const [retryDeadline, setRetryDeadline] = useState(0),
    [retrySeconds, setRetrySeconds] = useState(0);
  useEffect(() => {
    if (!retryDeadline) return;
    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((retryDeadline - Date.now()) / 1000),
      );
      setRetrySeconds(remaining);
      if (!remaining) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [retryDeadline]);
  async function run(action: () => Promise<void>) {
    if (lock.current || Date.now() < retryUntil.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setFields({});
    setMessage("");
    setRetryDeadline(0);
    setRetrySeconds(0);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError) setFields(e.fields);
      if (e instanceof ApiError && e.status === 429) {
        const deadline = retryAfterDeadline(e.retryAfter);
        retryUntil.current = deadline;
        setRetryDeadline(deadline);
        setRetrySeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, fields, message, setMessage, run, retrySeconds };
}
export function Field({
  name,
  label,
  type = "text",
  required = false,
  defaultValue = "",
  error,
  minLength,
  maxLength,
  autoComplete,
  children,
  accept,
  step,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  error?: string;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
  children?: ReactNode;
  accept?: string;
  step?: string | number;
}) {
  const controlId = name + useId();
  const [visible, setVisible] = useState(false);
  const input = (
    <input
      id={controlId}
      accept={accept}
      step={step}
      name={name}
      type={type === "password" && visible ? "text" : type}
      required={required}
      defaultValue={defaultValue}
      minLength={minLength}
      maxLength={maxLength}
      autoComplete={autoComplete}
      aria-invalid={!!error}
      aria-labelledby={`${controlId}-label`}
      aria-describedby={error ? `${controlId}-error` : undefined}
    />
  );
  return (
    <div className="field">
      <label htmlFor={controlId}>
        <span>
          <span id={`${controlId}-label`}>{label}</span>
          {required && (
            <span className="required-mark" aria-hidden="true">
              *
            </span>
          )}
        </span>
        {children}
      </label>
      {!children &&
        (type === "password" ? (
          <div className="password-field">
            {input}
            <button
              type="button"
              className="icon-button"
              aria-label={visible ? "Hide password" : "Show password"}
              aria-controls={controlId}
              onClick={() => setVisible(!visible)}
            >
              <Icon name={visible ? "eye-off" : "eye"} />
            </button>
          </div>
        ) : (
          input
        ))}
      {error && (
        <span className="field-error" id={`${controlId}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

export function ActionStatus({
  action,
  pendingLabel = "Saving changes…",
}: {
  action: ReturnType<typeof useAction>;
  pendingLabel?: string;
}) {
  return (
    <>
      {action.busy && (
        <div className="form-stack">
          <LoadingIndicator label={pendingLabel} />
          <ProgressBar label={pendingLabel} />
        </div>
      )}
      {action.error && (
        <p role="alert" className="field-error">
          {action.error}
        </p>
      )}
      {action.message && <p role="status">{action.message}</p>}
      {action.retrySeconds > 0 && (
        <p>Try again in {action.retrySeconds} seconds.</p>
      )}
    </>
  );
}
export function LoadStatus({
  loading,
  error,
  reload,
  label = "Loading…",
  skeleton = false,
  data,
}: {
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  label?: string;
  skeleton?: SkeletonKind | false;
  data?: unknown;
}) {
  return (
    <>
      {loading &&
        (skeleton && !data ? (
          <LoadingSkeleton label={label} kind={skeleton} />
        ) : (
          <LoadingIndicator label={label} />
        ))}
      {error && (
        <div role="alert">
          <p>{error}</p>
          <button
            className="text-button"
            disabled={loading}
            onClick={() => void reload()}
          >
            Try again
          </button>
        </div>
      )}
    </>
  );
}
export function AccountGate({ children }: { children: ReactNode }) {
  const { user, ready, error } = useShopping();
  if (!ready)
    return <LoadingSkeleton label="Loading your account…" kind="form" />;
  if (!user)
    return (
      <div className="panel">
        <p>{error || "Sign in to access your account."}</p>
        <Link className="button" href="/login">
          Sign in
        </Link>{" "}
        <Link href="/signup">Create account</Link>
      </div>
    );
  return children;
}
export const text = (form: FormData, name: string) =>
  String(form.get(name) ?? "").trim();
