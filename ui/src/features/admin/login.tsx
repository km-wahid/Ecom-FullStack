import Link from "@/components/ui/link";
import { useRouter } from "@/routing/navigation";
import { api } from "@/lib/api/client";
import {
  Field,
  useAction,
  ActionStatus,
  text,
} from "@/components/forms/remote";
import { useAdmin } from "./session";
export function StaffLogin() {
  const { admin, setSessionAdmin } = useAdmin(),
    action = useAction(),
    router = useRouter();
  if (admin)
    return (
      <section className="panel form-stack auth-section">
        <h1>You are signed in as {admin.fullName}</h1>
        <Link href="/admin" className="button">
          Open admin
        </Link>
      </section>
    );
  return (
    <section className="form-stack">
      <header className="page-heading">
        <h1>Staff sign in</h1>
        <p>
          Use an existing staff account. Customer accounts cannot sign in here.
        </p>
      </header>
      <form
        className="panel form-stack auth-section"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void action.run(async () => {
            const r = await api("post_admin_auth_login", {
              body: {
                email: text(f, "email"),
                password: String(f.get("password") ?? ""),
              },
            });
            if ("mfaRequired" in r.data) {
              action.setMessage(
                "The API requires staff verification. MFA is not supported by this release; contact the store owner.",
              );
              return;
            }
            setSessionAdmin(r.data.admin);
            router.replace("/admin");
          });
        }}
      >
        <Field
          name="email"
          label="Staff email"
          type="email"
          required
          autoComplete="username"
          maxLength={254}
          error={action.fields.email}
        />
        <Field
          name="password"
          label="Password"
          type="password"
          required
          autoComplete="current-password"
          maxLength={128}
          error={action.fields.password}
        />
        <ActionStatus action={action} pendingLabel="Signing in…" />
        <button
          className="button"
          disabled={action.busy || action.retrySeconds > 0}
          aria-busy={action.busy}
        >
          {action.busy ? "Signing in…" : "Sign in to admin"}
        </button>
      </form>
    </section>
  );
}
