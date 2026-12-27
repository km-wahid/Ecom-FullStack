import { LoadingSkeleton } from "@/components/ui/loading";
import { useState, useSyncExternalStore } from "react";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  ActionStatus,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { credentials } from "./credentials";
export function Ticket({ id }: { id: string }) {
  const { user, ready } = useShopping(),
    saved = useSyncExternalStore(
      credentials.subscribe,
      credentials.getSnapshot,
      credentials.getServerSnapshot,
    ),
    [token, setToken] = useState("");
  if (!ready || !saved.ready)
    return <LoadingSkeleton label="Loading ticket access…" kind="form" />;
  const credential = saved.value[id];
  if (!user && !credential)
    return (
      <form
        className="panel form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          credentials.update((s) => ({ ...s, [id]: token.trim() }));
        }}
      >
        <p>
          Enter the private credential returned when this guest ticket was
          created.
        </p>
        <label className="field">
          Ticket access credential
          <input
            type="password"
            required
            pattern="[a-f0-9]{64}"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <button className="button">Open ticket</button>
      </form>
    );
  return (
    <TicketContents
      key={`${id}-${user?.id ?? "guest"}-${credential ?? ""}`}
      id={id}
      token={credential}
    />
  );
}
function TicketContents({ id, token }: { id: string; token?: string }) {
  const [page, setPage] = useState(1),
    ticket = useResource(
      "get_support_tickets_publicId",
      { publicId: id },
      undefined,
      token,
    ),
    messages = useResource(
      "get_support_tickets_publicId_messages",
      { publicId: id },
      `page=${page}&perPage=20`,
      token,
    ),
    action = useAction();
  return (
    <div className="form-stack">
      <LoadStatus {...ticket} />
      <LoadStatus {...messages} />
      {ticket.data && (
        <div className="panel">
          <h2>{ticket.data.data.ticket.subject}</h2>
          <p>Status: {ticket.data.data.ticket.status}</p>
        </div>
      )}
      {token && (
        <button
          className="text-button"
          onClick={() =>
            credentials.update((s) =>
              Object.fromEntries(
                Object.entries(s).filter(([key]) => key !== id),
              ),
            )
          }
        >
          Forget this ticket credential
        </button>
      )}
      {messages.data?.data.map((message) => (
        <article className="panel" key={message.id}>
          <h3>{message.author}</h3>
          <p className="user-text">{message.body}</p>
        </article>
      ))}
      {messages.data && (
        <nav className="actions" aria-label="Message pages">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous messages
          </button>
          <span>Page {page}</span>
          <button
            disabled={page >= messages.data.metadata.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next messages
          </button>
        </nav>
      )}
      {ticket.data && ticket.data.data.ticket.status !== "closed" && (
        <form
          className="panel form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            void action.run(async () => {
              await api("post_support_tickets_publicId_messages", {
                params: { publicId: id },
                ticketToken: token,
                body: { body: text(f, "body") },
              });
              form.reset();
              await messages.reload();
              action.setMessage("Reply sent.");
            });
          }}
        >
          <label className="field">
            Your reply
            <textarea name="body" required maxLength={10000} />
          </label>
          <ActionStatus action={action} pendingLabel="Sending your reply…" />
          <button className="button" disabled={action.busy}>
            Send reply
          </button>
        </form>
      )}
    </div>
  );
}
