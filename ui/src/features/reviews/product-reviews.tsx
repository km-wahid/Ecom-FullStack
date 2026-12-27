import { usePathname, useRouter, useSearchParams } from "@/routing/navigation";
import Link from "@/components/ui/link";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  ActionStatus,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
export function ProductReviews({ slug }: { slug: string }) {
  const { user } = useShopping(),
    search = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const page = Math.max(
    1,
    Math.min(100000, Number(search.get("reviewPage")) || 1),
  );
  const sort =
    ["newest", "highest", "lowest"].find(
      (v) => v === search.get("reviewSort"),
    ) ?? "newest";
  const rating = Number(search.get("reviewRating"));
  const query = new URLSearchParams({
    page: String(page),
    perPage: "10",
    sort,
  });
  if (Number.isInteger(rating) && rating >= 1 && rating <= 5)
    query.set("rating", String(rating));
  const resource = useResource(
      "get_products_slug_reviews",
      { slug },
      query.toString(),
    ),
    summary = useResource("get_products_slug_reviews_summary", { slug }),
    action = useAction();
  function change(key: string, value: string) {
    const next = new URLSearchParams(search.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "reviewPage") next.delete("reviewPage");
    router.replace(`${pathname}?${next}`, { scroll: false });
  }
  return (
    <section className="container section form-stack">
      <h2>Customer reviews</h2>
      <LoadStatus {...summary} />
      {summary.data && (
        <p>
          {summary.data.data.summary.count} verified-purchase reviews
          {summary.data.data.summary.averageRating !== null
            ? ` · ${summary.data.data.summary.averageRating.toFixed(1)} / 5`
            : ""}
        </p>
      )}
      <div className="actions">
        <label>
          Sort reviews{" "}
          <select
            value={sort}
            onChange={(e) => change("reviewSort", e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="highest">Highest rating</option>
            <option value="lowest">Lowest rating</option>
          </select>
        </label>
        <label>
          Filter rating{" "}
          <select
            value={rating >= 1 && rating <= 5 ? rating : ""}
            onChange={(e) => change("reviewRating", e.target.value)}
          >
            <option value="">All ratings</option>
            {[1, 2, 3, 4, 5].map((r) => (
              <option key={r} value={r}>
                {r} stars
              </option>
            ))}
          </select>
        </label>
      </div>
      <LoadStatus {...resource} />
      <ActionStatus action={action} />
      {resource.data?.data.map((review) => (
        <article className="panel form-stack" key={review.id}>
          <h3>
            <span className="rating-star" aria-hidden="true">
              ★
            </span>{" "}
            {review.rating} / 5 · Verified purchase
          </h3>
          <p className="user-text">{review.body}</p>
          {user ? (
            <form
              className="form-stack"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void action.run(async () => {
                  await api("post_reviews_id_reports", {
                    params: { id: review.id },
                    body: { reason: text(f, "reason") },
                  });
                  action.setMessage(
                    "Report received. The review remains visible while it is assessed.",
                  );
                });
              }}
            >
              <label className="field">
                Reason for reporting review {review.id}
                <input name="reason" required maxLength={1000} />
              </label>
              <button className="text-button" disabled={action.busy}>
                Report review {review.id}
              </button>
            </form>
          ) : (
            <Link href="/login">Sign in to report a review</Link>
          )}
        </article>
      ))}
      {resource.data && !resource.data.data.length && (
        <p>No reviews match this selection.</p>
      )}
      {resource.data && resource.data.metadata.lastPage > 1 && (
        <nav className="actions" aria-label="Review pages">
          <button
            disabled={page <= 1}
            onClick={() => change("reviewPage", String(page - 1))}
          >
            Previous reviews
          </button>
          <span>Page {page}</span>
          <button
            disabled={page >= resource.data.metadata.lastPage}
            onClick={() => change("reviewPage", String(page + 1))}
          >
            Next reviews
          </button>
        </nav>
      )}
    </section>
  );
}
