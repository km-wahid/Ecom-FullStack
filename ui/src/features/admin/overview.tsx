import Link from "@/components/ui/link";
import { useAdmin } from "./session";
import { canUse } from "./permissions";
import { api } from "@/lib/api/client";
import { ActionStatus, Field, useAction } from "@/components/forms/remote";
export function AdminOverview() {
  const { admin, setSessionAdmin } = useAdmin();
  const action = useAction();
  return (
    <>
      <header className="page-heading">
        <h1>Store administration</h1>
        <p>Manage your catalog, inventory and customer orders.</p>
      </header>
      {admin && (
        <form
          className="panel form-stack"
          onSubmit={(event) => {
            event.preventDefault();
            const fullName = String(
              new FormData(event.currentTarget).get("fullName") ?? "",
            ).trim();
            void action.run(async () => {
              const result = await api("patch_admin_account_profile", {
                body: { fullName },
              });
              setSessionAdmin(result.data.admin);
              action.setMessage("Your name was saved.");
            });
          }}
        >
          <h2>Your profile</h2>
          <Field
            key={admin.fullName}
            name="fullName"
            label="Your name"
            required
            maxLength={120}
            defaultValue={admin.fullName ?? ""}
            error={action.fields.fullName}
          />
          <ActionStatus action={action} />
          <button className="button" disabled={action.busy}>
            Save name
          </button>
        </form>
      )}
      <div className="link-grid">
        {canUse(admin, "get_admin_orders") && (
          <Link className="panel" href="/admin/orders">
            <h2>Orders</h2>
            <p>Review customer orders and update their status.</p>
          </Link>
        )}
        {canUse(admin, "get_admin_staff") && (
          <Link className="panel" href="/admin/staff">
            <h2>Staff and roles</h2>
            <p>Manage staff accounts, role assignments and permissions.</p>
          </Link>
        )}
        {canUse(admin, "get_admin_products") && (
          <Link className="panel" href="/admin/products">
            <h2>Catalog</h2>
            <p>
              Create draft products, manage variants and images, then publish
              when ready.
            </p>
          </Link>
        )}
        {(canUse(admin, "get_admin_categories") ||
          canUse(admin, "post_admin_categories")) && (
          <Link className="panel" href="/admin/categories">
            <h2>Categories</h2>
            <p>Organize products and manage visibility.</p>
          </Link>
        )}
        {(canUse(admin, "get_admin_attributes") ||
          canUse(admin, "post_admin_attributes")) && (
          <Link className="panel" href="/admin/attributes">
            <h2>Product options</h2>
            <p>Manage attributes and their values.</p>
          </Link>
        )}
        {canUse(admin, "post_admin_inventory_adjustments") && (
          <Link className="panel" href="/admin/inventory">
            <h2>Inventory</h2>
            <p>Review stock and submit recorded adjustments.</p>
          </Link>
        )}
      </div>
      {admin && !admin.isSuperAdmin && admin.permissions.length === 0 && (
        <p>
          Your account has no catalog or inventory access. Ask the store owner
          to assign the appropriate permissions.
        </p>
      )}
    </>
  );
}
