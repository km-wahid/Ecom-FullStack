import { useState } from "react";
import { useSearchParams } from "@/routing/navigation";
import { api } from "@/lib/api/client";
import type { Role, Permission } from "@/lib/api/contracts";
import {
  ActionStatus,
  Field,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { AdminAccess, useAdmin } from "./session";
import { adminPage, canUse } from "./permissions";
import { AdminPagination, ConfirmButton } from "./primitives";
import { AccessAssignments } from "./access-assignments";
import { useAccessOptions } from "./access-options";
import styles from "./admin.module.css";

export function RoleManager() {
  return (
    <AdminAccess operation="get_admin_roles">
      <RoleList />
    </AdminAccess>
  );
}
function RoleList() {
  const params = useSearchParams(),
    { admin, refresh } = useAdmin();
  const resource = useResource(
    "get_admin_roles",
    undefined,
    "page=" + adminPage(params.get("page")) + "&perPage=20",
  );
  const options = useAccessOptions(
      canUse(admin, "get_admin_permissions") ? "permissions" : null,
    ),
    action = useAction();
  const [editing, setEditing] = useState<Role | null>(null);
  const writable = canUse(admin, "post_admin_roles");
  async function saved() {
    setEditing(null);
    await Promise.all([resource.reload(), refresh()]);
  }
  return (
    <div className="form-stack">
      <header className="page-heading">
        <h1>Roles and permissions</h1>
        <p>
          Assign existing permissions to custom roles. System roles are
          read-only.
        </p>
      </header>
      {!writable && (
        <p>
          Read-only access. An active super admin is required to make changes.
        </p>
      )}
      <LoadStatus {...resource} label="Loading roles…" skeleton="list" />
      <ActionStatus action={action} />
      <div className={styles.grid}>
        {resource.data?.data.map((r) => (
          <article className="panel form-stack" key={r.id}>
            <h2>{r.name}</h2>
            <p>
              {r.slug}
              {r.isSystem ? " · System role" : " · Custom role"}
            </p>
            {r.description && <p>{r.description}</p>}
            <p>
              Permissions:{" "}
              {r.permissions.map((p) => p.key).join(", ") || "None"}
            </p>
            {writable && !r.isSystem && (
              <div className="actions">
                <button
                  className="text-button"
                  disabled={action.busy}
                  onClick={() => setEditing(r)}
                >
                  Edit {r.name}
                </button>
                <ConfirmButton
                  label={"Delete " + r.name}
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(async () => {
                      await api("delete_admin_roles_id", {
                        params: { id: r.id },
                      });
                      await saved();
                    })
                  }
                >
                  Delete this custom role? The API rejects deletion if the role
                  is assigned to staff.
                </ConfirmButton>
              </div>
            )}
          </article>
        ))}
      </div>
      {resource.data && !resource.data.data.length && <p>No roles found.</p>}
      {resource.data && <AdminPagination metadata={resource.data.metadata} />}
      <LoadStatus {...options} />
      {writable && (
        <RoleForm
          key={editing?.id ?? "new"}
          role={editing}
          permissions={options.data?.permissions ?? null}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}
      {options.data && (
        <section className="panel">
          <h2>Permission catalog</h2>
          <ul>
            {options.data.permissions.map((p) => (
              <li key={p.id}>
                <strong>{p.key}</strong> · {p.module}
                {p.description && " — " + p.description}
              </li>
            ))}
          </ul>
          {!options.data.permissions.length && <p>No permissions available.</p>}
        </section>
      )}
    </div>
  );
}
function RoleForm({
  role,
  permissions,
  onSaved,
  onCancel,
}: {
  role: Role | null;
  permissions: Permission[] | null;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const action = useAction();
  return (
    <section className="panel form-stack">
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          void action.run(async () => {
            const body = {
              name: text(f, "name"),
              description: text(f, "description") || null,
            };
            if (role)
              await api("patch_admin_roles_id", {
                params: { id: role.id },
                body,
              });
            else {
              await api("post_admin_roles", {
                body: { ...body, slug: text(f, "slug") },
              });
              form.reset();
            }
            await onSaved();
            action.setMessage("Role saved.");
          });
        }}
      >
        <h2>{role ? "Edit custom role" : "Create custom role"}</h2>
        <Field
          name="name"
          label="Role name"
          required
          maxLength={120}
          defaultValue={role?.name}
          error={action.fields.name}
        />
        {!role && (
          <Field
            name="slug"
            label="Role slug"
            required
            maxLength={120}
            error={action.fields.slug}
          />
        )}
        <Field
          name="description"
          label="Description (optional)"
          maxLength={1000}
          defaultValue={role?.description ?? ""}
          error={action.fields.description}
        />
        {!role && (
          <p>
            New roles start with no permissions. Edit the role after creation to
            assign permissions.
          </p>
        )}
        <ActionStatus action={action} />
        <div className="actions">
          <button className="button" disabled={action.busy}>
            Save role
          </button>
          {role && (
            <button className="text-button" type="button" onClick={onCancel}>
              Cancel editing
            </button>
          )}
        </div>
      </form>
      {role && permissions && (
        <AccessAssignments
          title="Role permissions"
          options={permissions.map((p) => ({
            id: p.id,
            name: p.key,
            description: p.description,
          }))}
          selected={role.permissions.map((p) => p.id)}
          limit={100}
          onSave={async (permissionIds) => {
            await api("put_admin_roles_id_permissions", {
              params: { id: role.id },
              body: { permissionIds },
            });
            await onSaved();
          }}
        />
      )}
    </section>
  );
}
