import { LoadingSkeleton } from "@/components/ui/loading";
import { useState, useSyncExternalStore } from "react";
import Link from "@/components/ui/link";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  ActionStatus,
  Field,
  text,
  useAction,
} from "@/components/forms/remote";
import { canonicalPhone } from "@/features/checkout/checkout.validation";
import { credentials } from "./credentials";
export function NewTicket() {
  const { user, ready } = useShopping(),
    action = useAction(),
    [created, setCreated] = useState<{
      id: string;
      credential: string | null;
    } | null>(null);
  const saved = useSyncExternalStore(
    credentials.subscribe,
    credentials.getSnapshot,
    credentials.getServerSnapshot,
  );
  if (!ready || !saved.ready)
    return <LoadingSkeleton label="Preparing support…" kind="form" />;
  return (
    <div className="form-stack">
      {created ? (
        <div className="panel form-stack" role="status">
          <h2>Ticket created</h2>
          {created.credential && (
            <>
              <p>
                Save this private access credential. You will need it to reopen
                this ticket outside this tab. It is returned only once.
              </p>
              <code className="credential">{created.credential}</code>
            </>
          )}
          <Link className="button" href={`/support/${created.id}`}>
            Open your ticket
          </Link>
        </div>
      ) : (
        <form
          className="panel form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action.run(async () => {
              const response = await api("post_support_tickets", {
                body: {
                  subject: text(f, "subject"),
                  body: text(f, "body"),
                  ...(!user
                    ? {
                        contact: {
                          name: text(f, "name"),
                          email: text(f, "email"),
                          ...(text(f, "phone")
                            ? { phone: canonicalPhone(text(f, "phone")) }
                            : {}),
                        },
                      }
                    : {}),
                },
              });
              const { ticket, accessCredential } = response.data;
              if (accessCredential)
                credentials.update((s) => ({
                  ...s,
                  [ticket.publicId]: accessCredential,
                }));
              setCreated({ id: ticket.publicId, credential: accessCredential });
            });
          }}
        >
          <h2>How can we help?</h2>
          {!user && (
            <>
              <Field
                name="name"
                label="Your name"
                required
                maxLength={120}
                autoComplete="name"
                error={action.fields["contact.name"]}
              />
              <Field
                name="email"
                label="Contact email"
                required
                type="email"
                maxLength={254}
                autoComplete="email"
                error={action.fields["contact.email"]}
              />
              <Field
                name="phone"
                label="Mobile number (optional)"
                type="tel"
                maxLength={20}
                error={action.fields["contact.phone"]}
              />
            </>
          )}
          <Field
            name="subject"
            label="Subject"
            required
            maxLength={200}
            error={action.fields.subject}
          />
          <label className="field">
            Message
            <textarea name="body" required maxLength={10000} />
          </label>
          <ActionStatus
            action={action}
            pendingLabel="Creating your support ticket…"
          />
          <button className="button" disabled={action.busy}>
            Create support ticket
          </button>
        </form>
      )}
      {user ? (
        <Link href="/account/support">Your support tickets</Link>
      ) : (
        <Link href="/login">Sign in to see your account tickets</Link>
      )}
    </div>
  );
}
