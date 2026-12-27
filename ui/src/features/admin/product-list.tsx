import { Allowed } from "./session";
import Link from "@/components/ui/link";
import { useSearchParams } from "@/routing/navigation";
import { LoadStatus, useResource } from "@/components/forms/remote";
import { AdminAccess } from "./session";
import { adminPage } from "./permissions";
import { AdminPagination } from "./primitives";
import { formatMoney } from "@/lib/format/money";
import styles from "./admin.module.css";
export function Products() {
  return (
    <AdminAccess operation="get_admin_products">
      <ProductList />
    </AdminAccess>
  );
}
export function ProductList({ inventory = false }: { inventory?: boolean }) {
  const search = useSearchParams(),
    page = adminPage(search.get("page")),
    q = search.get("q")?.trim().slice(0, 120) ?? "",
    status =
      ["draft", "published", "unpublished", "archived"].find(
        (s) => s === search.get("status"),
      ) ?? "";
  const query = new URLSearchParams({ page: String(page), perPage: "20" });
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  const resource = useResource(
    "get_admin_products",
    undefined,
    query.toString(),
  );
  return (
    <div className="form-stack">
      <div className={styles.heading}>
        <h1>
          {inventory ? "Select a product for stock adjustment" : "Products"}
        </h1>
        {!inventory && (
          <Allowed operation="post_admin_products">
            <Link className="button" href="/admin/products/new">
              Create product
            </Link>
          </Allowed>
        )}
      </div>
      <form
        className="actions"
        action={inventory ? "/admin/inventory" : "/admin/products"}
        key={q + status}
      >
        <label className="field">
          Search products
          <input name="q" maxLength={120} defaultValue={q} />
        </label>
        <label className="field">
          Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            {["draft", "published", "unpublished", "archived"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-secondary">Apply search</button>
      </form>
      <LoadStatus {...resource} label="Loading products…" skeleton="list" />
      {resource.data && (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">Product catalog</caption>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Status</th>
                  <th scope="col">Variants</th>
                  <th scope="col">Current price</th>
                </tr>
              </thead>
              <tbody>
                {resource.data.data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link
                        href={
                          inventory
                            ? "/admin/inventory?product=" + p.id
                            : "/admin/products/" + p.id
                        }
                      >
                        {p.name}
                      </Link>
                      <p className="small muted">{p.slug}</p>
                    </td>
                    <td>{p.status}</td>
                    <td>{p.variants.length}</td>
                    <td>
                      {p.variants.length
                        ? formatMoney(
                            p.variants.reduce(
                              (min, v) =>
                                BigInt(v.currentPrice) < BigInt(min)
                                  ? v.currentPrice
                                  : min,
                              p.variants[0].currentPrice,
                            ),
                          )
                        : "No variants"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!resource.data.data.length && (
            <p>No products match this selection.</p>
          )}
          <AdminPagination metadata={resource.data.metadata} />
        </>
      )}
    </div>
  );
}
