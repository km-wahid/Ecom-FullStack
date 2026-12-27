import { useState } from "react";
import { api } from "@/lib/api/client";
import {
  AccountGate,
  ActionStatus,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
export function OwnReviews() {
  return (
    <AccountGate>
      <Reviews />
    </AccountGate>
  );
}
function Reviews() {
  const [page, setPage] = useState(1),
    resource = useResource(
      "get_account_reviews",
      undefined,
      `page=${page}&perPage=10`,
    ),
    action = useAction();
  return (
    <div className="form-stack">
      <LoadStatus {...resource} />
      <ActionStatus action={action} />
      <p>
        Existing reviews can be edited here. New reviews will become available
        when eligible delivered purchases can be listed.
      </p>
      {resource.data?.data.map((review) => (
        <form
          key={`${review.id}-${review.updatedAt}`}
          className="panel form-stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void action.run(async () => {
              await api("patch_account_reviews_id", {
                params: { id: review.id },
                body: {
                  rating: Number(f.get("rating")),
                  body: text(f, "body"),
                },
              });
              await resource.reload();
              action.setMessage("Review updated and submitted for moderation.");
            });
          }}
        >
          <h2>Your review</h2>
          <p>Status: {review.status}</p>
          <label className="field">
            Rating
            <select name="rating" defaultValue={review.rating}>
              {[1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={r}>
                  {r} stars
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Your review
            <textarea
              name="body"
              required
              maxLength={5000}
              defaultValue={review.body}
            />
          </label>
          <button className="button" disabled={action.busy}>
            Update review
          </button>
        </form>
      ))}
      {resource.data && !resource.data.data.length && (
        <p>You have no reviews yet.</p>
      )}
      {resource.data && (
        <div className="actions">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span>Page {page}</span>
          <button
            disabled={page >= resource.data.metadata.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
