import { useState, type ReactNode } from "react";
import Link from "@/components/ui/link";
import { usePathname, useSearchParams } from "@/routing/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/loading";
import type { Pagination } from "@/lib/api/contracts";
export function ConfirmButton({
  label,
  children,
  onConfirm,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  onConfirm: () => Promise<void>;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="button button-danger"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={label}>
        <div className="form-stack">
          <p>{children}</p>
          <div className="actions">
            <button
              className="button button-danger"
              disabled={disabled}
              aria-busy={disabled}
              onClick={async () => {
                await onConfirm();
                setOpen(false);
              }}
            >
              {disabled && <Spinner />} Confirm {label.toLowerCase()}
            </button>
            <button
              className="button button-secondary"
              disabled={disabled}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
export function AdminPagination({ metadata }: { metadata: Pagination }) {
  const params = useSearchParams(),
    path = usePathname();
  function href(page: number) {
    const next = new URLSearchParams(params.toString());
    next.set("page", String(page));
    return path + "?" + next;
  }
  return (
    <nav className="actions" aria-label="Admin list pages">
      {metadata.currentPage > 1 && (
        <Link
          className="button button-secondary"
          href={href(metadata.currentPage - 1)}
        >
          Previous page
        </Link>
      )}
      <span>
        Page {metadata.currentPage} of {Math.max(1, metadata.lastPage)} ·{" "}
        {metadata.total} entries
      </span>
      {metadata.currentPage < metadata.lastPage && (
        <Link
          className="button button-secondary"
          href={href(metadata.currentPage + 1)}
        >
          Next page
        </Link>
      )}
    </nav>
  );
}
