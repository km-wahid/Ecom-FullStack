import { useState } from "react";
import Link from "@/components/ui/link";
import {
  AccountGate,
  LoadStatus,
  useResource,
} from "@/components/forms/remote";
export function OwnTickets() {
  return (
    <AccountGate>
      <Tickets />
    </AccountGate>
  );
}
function Tickets() {
  const [page, setPage] = useState(1),
    resource = useResource(
      "get_account_support_tickets",
      undefined,
      `page=${page}&perPage=10`,
    );
  return (
    <div className="form-stack">
      <Link href="/support" className="button">
        Open a support ticket
      </Link>
      <LoadStatus {...resource} />
      {resource.data?.data.map((t) => (
        <Link
          className="panel"
          key={t.publicId}
          href={`/support/${t.publicId}`}
        >
          <h2>{t.subject}</h2>
          <p>{t.status}</p>
        </Link>
      ))}
      {resource.data && !resource.data.data.length && (
        <p>No support tickets yet.</p>
      )}
      {resource.data && (
        <nav className="actions" aria-label="Ticket pages">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous tickets
          </button>
          <span>Page {page}</span>
          <button
            disabled={page >= resource.data.metadata.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next tickets
          </button>
        </nav>
      )}
    </div>
  );
}
