import { PasswordRecovery, useCustomerOptions } from "./customer-security";
import { useState } from "react";
import { useRouter, useSearchParams } from "@/routing/navigation";
import Link from "@/components/ui/link";
import { canonicalPhone } from "@/features/checkout/checkout.validation";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  ActionStatus,
  Field,
  text,
  useAction,
} from "@/components/forms/remote";
export function AuthForm({ signup = false }: { signup?: boolean }) {
  const action = useAction(),
    router = useRouter(),
    { refresh } = useShopping();
  const params = useSearchParams();
  const trackAfterLogin = params.get("next") === "/track-order";
  const options = useCustomerOptions();
  const mobileSignup = signup && options?.mobileEnabled;
  const [challenge, setChallenge] = useState<{
    id: string;
    phone: string;
  } | null>(null);
  const [loginUsingMobile, setLoginUsingMobile] = useState(true);
  const [mergeNotice, setMergeNotice] = useState("");
  if (!signup && params.get("recover") === "1") return <PasswordRecovery />;
  const mobileLogin = !signup && options?.mobileEnabled && loginUsingMobile;
  return (
    <>
      <form
        className="form-stack panel"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void action.run(async () => {
            const email = text(form, "email"),
              password = String(form.get("password") ?? "");
            const phone = canonicalPhone(text(form, "phone"));
            if (mobileSignup && (!challenge || challenge.phone !== phone)) {
              const reply = await api("post_auth_mobile_challenges", {
                body: { phone, purpose: "signup" },
              });
              setChallenge({ id: reply.data.challengeId, phone });
              action.setMessage("Enter the SMS code to create your account.");
              return;
            }
            const response = signup
              ? await api("post_auth_signup", {
                  body: {
                    fullName: text(form, "fullName"),
                    ...(email ? { email } : {}),
                    ...(mobileSignup && challenge
                      ? { challengeId: challenge.id, code: text(form, "code") }
                      : {}),
                    password,
                    passwordConfirmation: String(
                      form.get("passwordConfirmation") ?? "",
                    ),
                    ...(text(form, "phone")
                      ? { phone: canonicalPhone(text(form, "phone")) }
                      : {}),
                  },
                })
              : await api("post_auth_login", {
                  body: { ...(mobileLogin ? { phone } : { email }), password },
                });
            await refresh({ force: true });
            if (response.data.cartMergeAdjustments.length) {
              setMergeNotice(
                "Your bags were combined. Some quantities were adjusted for availability or purchase limits. Please review your bag.",
              );
            } else {
              router.replace(trackAfterLogin ? "/track-order" : "/account");
            }
          });
        }}
      >
        {signup && (
          <Field
            name="fullName"
            label="Full name"
            required
            autoComplete="name"
            maxLength={120}
            error={action.fields.fullName}
          />
        )}
        {!signup && options?.mobileEnabled && (
          <button
            type="button"
            className="text-button"
            onClick={() => setLoginUsingMobile(!loginUsingMobile)}
          >
            {mobileLogin ? "Sign in with email" : "Sign in with mobile"}
          </button>
        )}
        {!mobileLogin && (
          <Field
            name="email"
            label={mobileSignup ? "Email (optional)" : "Email"}
            type="email"
            required={!mobileSignup}
            autoComplete="email"
            maxLength={254}
            error={action.fields.email}
          />
        )}
        {(signup || mobileLogin) && (
          <Field
            name="phone"
            label={
              mobileSignup || mobileLogin ? "Mobile number" : "Phone (optional)"
            }
            type="tel"
            autoComplete="tel"
            maxLength={20}
            required={!!(mobileSignup || mobileLogin)}
            error={action.fields.phone}
          />
        )}
        {mobileSignup && challenge && (
          <Field
            name="code"
            label="SMS code"
            autoComplete="one-time-code"
            maxLength={6}
          />
        )}
        <Field
          name="password"
          label="Password"
          type="password"
          required
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 8 : 1}
          maxLength={128}
          error={action.fields.password}
        />
        {signup && (
          <Field
            name="passwordConfirmation"
            label="Confirm password"
            type="password"
            required
            autoComplete="new-password"
            error={action.fields.passwordConfirmation}
          />
        )}
        <ActionStatus
          action={action}
          pendingLabel={signup ? "Creating your account…" : "Signing in…"}
        />
        <button
          className="button"
          disabled={action.busy || action.retrySeconds > 0}
          aria-busy={action.busy}
        >
          {action.busy
            ? "Please wait…"
            : mobileSignup && !challenge
              ? "Send verification code"
              : signup
                ? "Create account"
                : "Sign in"}
        </button>
      </form>
      {mergeNotice && (
        <div className="panel" role="status">
          <p>{mergeNotice}</p>
          <Link className="button" href="/cart">
            Review your bag
          </Link>{" "}
          <Link href="/account">Continue to account</Link>
        </div>
      )}
      {!signup && (options?.mobileEnabled || options?.emailRecoveryEnabled) && (
        <Link href="/login?recover=1">Forgot password?</Link>
      )}
      <p className="auth-link">
        <Link href={signup ? "/login" : "/signup"}>
          {signup ? "Already registered? Sign in" : "Create an account"}
        </Link>
      </p>
    </>
  );
}
