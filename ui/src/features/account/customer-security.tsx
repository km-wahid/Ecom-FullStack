import { useState } from "react";
import Link from "@/components/ui/link";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  ActionStatus,
  Field,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { useRouter } from "@/routing/navigation";

export function useCustomerOptions() {
  return useResource("get_auth_customer_options").data?.data;
}

function NewPasswordFields() {
  return (
    <>
      <Field
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        required
      />
      <Field
        name="passwordConfirmation"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        required
      />
    </>
  );
}

export function CustomerSecurity({
  options,
}: {
  options: ReturnType<typeof useCustomerOptions>;
}) {
  const { user, refresh, logout, pending } = useShopping();
  const router = useRouter();
  const action = useAction();
  const [mode, setMode] = useState<"phone" | "password" | "email" | null>(null);
  const [challengeId, setChallengeId] = useState("");
  if (!user) return null;

  function open(next: typeof mode) {
    setMode(next);
    setChallengeId("");
    action.setMessage("");
  }

  return (
    <section className="panel form-stack" aria-labelledby="customer-security">
      <h2 id="customer-security">Security</h2>
      {options?.securityEnabled && (
        <div className="actions">
          {options.mobileEnabled && (
            <button
              className="text-button"
              type="button"
              onClick={() => open("phone")}
            >
              Change mobile number
            </button>
          )}
          <button
            className="text-button"
            type="button"
            onClick={() => open("password")}
          >
            Change password
          </button>
          {options.emailRecoveryEnabled &&
            user.email &&
            !user.emailVerifiedAt && (
              <button
                className="text-button"
                type="button"
                onClick={() => open("email")}
              >
                Verify email
              </button>
            )}
        </div>
      )}
      {options?.securityEnabled && mode && (
        <form
          key={mode}
          className="form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            void action.run(async () => {
              if (mode === "phone" && !challengeId) {
                const reply = await api("post_account_mobile_challenges", {
                  body: { phone: text(fields, "phone") },
                });
                setChallengeId(reply.data.challengeId);
                action.setMessage(
                  "Enter the code sent to the new mobile number.",
                );
                return;
              }
              if (mode === "email") {
                const token = text(fields, "token");
                if (!token) {
                  await api("post_account_email_verification");
                  action.setMessage(
                    "Check your email for the verification token.",
                  );
                } else {
                  await api("post_auth_email_verify", { body: { token } });
                  await refresh({ force: true });
                  open(null);
                  action.setMessage("Email verified.");
                }
                return;
              }
              const currentPassword = String(
                fields.get("currentPassword") ?? "",
              );
              if (mode === "phone")
                await api("post_account_mobile_confirm", {
                  body: {
                    challengeId,
                    code: text(fields, "code"),
                    currentPassword,
                  },
                });
              else
                await api("post_account_password_change", {
                  body: {
                    currentPassword,
                    password: String(fields.get("password") ?? ""),
                    passwordConfirmation: String(
                      fields.get("passwordConfirmation") ?? "",
                    ),
                  },
                });
              await refresh({ force: true });
              router.replace("/login");
            });
          }}
        >
          {mode === "phone" && !challengeId && (
            <Field
              name="phone"
              label="New mobile number"
              type="tel"
              autoComplete="tel"
              required
            />
          )}
          {mode === "phone" && challengeId && (
            <Field
              name="code"
              label="SMS code"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />
          )}
          {(mode === "password" || (mode === "phone" && challengeId)) && (
            <Field
              name="currentPassword"
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
            />
          )}
          {mode === "password" && <NewPasswordFields />}
          {mode === "email" && (
            <Field name="token" label="Email verification token" />
          )}
          <button
            className="button"
            disabled={action.busy || action.retrySeconds > 0}
          >
            {mode === "email"
              ? "Send or confirm verification"
              : mode === "phone" && !challengeId
                ? "Send code"
                : "Save change"}
          </button>
        </form>
      )}
      <ActionStatus action={action} />
      <button
        className="text-button"
        type="button"
        disabled={pending || action.busy}
        onClick={() => void logout()}
      >
        Sign out
      </button>
    </section>
  );
}

export function PasswordRecovery() {
  const options = useCustomerOptions();
  const [preference, setMethod] = useState<"email" | "mobile">();
  const method = preference ?? (options?.mobileEnabled ? "mobile" : "email");
  const [challengeId, setChallengeId] = useState("");
  const [requested, setRequested] = useState(false);
  const action = useAction();
  const router = useRouter();
  if (!options?.mobileEnabled && !options?.emailRecoveryEnabled)
    return (
      <p>
        Account recovery is currently unavailable.{" "}
        <Link href="/login">Back to sign in</Link>
      </p>
    );
  return (
    <form
      className="panel form-stack"
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void action.run(async () => {
          if (!requested) {
            if (method === "mobile") {
              const reply = await api("post_auth_mobile_challenges", {
                body: { phone: text(fields, "phone"), purpose: "reset" },
              });
              setChallengeId(reply.data.challengeId);
            } else
              await api("post_auth_password_forgot", {
                body: { email: text(fields, "email") },
              });
            setRequested(true);
            action.setMessage(
              "If this account is eligible, instructions will be sent.",
            );
            return;
          }
          const passwords = {
            password: String(fields.get("password") ?? ""),
            passwordConfirmation: String(
              fields.get("passwordConfirmation") ?? "",
            ),
          };
          if (method === "mobile")
            await api("post_auth_mobile_reset", {
              body: { ...passwords, challengeId, code: text(fields, "code") },
            });
          else
            await api("post_auth_password_reset", {
              body: { ...passwords, token: text(fields, "token") },
            });
          router.replace("/login");
        });
      }}
    >
      <h2>Reset password</h2>
      {options?.mobileEnabled &&
        options?.emailRecoveryEnabled &&
        !requested && (
          <label className="field">
            Recovery method
            <select
              value={method}
              onChange={(event) =>
                setMethod(event.target.value === "mobile" ? "mobile" : "email")
              }
            >
              <option value="mobile">Mobile</option>
              <option value="email">Email</option>
            </select>
          </label>
        )}
      {requested ? (
        <>
          {method === "mobile" ? (
            <Field
              name="code"
              label="SMS code"
              autoComplete="one-time-code"
              maxLength={6}
              required
            />
          ) : (
            <Field name="token" label="Password reset token" required />
          )}
          <NewPasswordFields />
        </>
      ) : method === "mobile" ? (
        <Field
          name="phone"
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          required
        />
      ) : (
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
        />
      )}
      <ActionStatus action={action} />
      <button
        className="button"
        disabled={action.busy || action.retrySeconds > 0}
      >
        {requested ? "Reset password" : "Send instructions"}
      </button>
      <Link href="/login">Back to sign in</Link>
    </form>
  );
}
