import { useState } from "react";
import { useSearchParams } from "@/routing/navigation";
import { api } from "@/lib/api/client";
import type { Staff, Role } from "@/lib/api/contracts";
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
import { useAccessOptions } from "./access-options";
import { AccessAssignments } from "./access-assignments";
import styles from "./admin.module.css";

export function StaffManager() {
  return (
    <AdminAccess operation="get_admin_staff">
      <StaffList />
    </AdminAccess>
  );
}
function StaffList() {
  const params = useSearchParams(),
    { admin, refresh } = useAdmin();
  const resource = useResource(
    "get_admin_staff",
    undefined,
    "page=" + adminPage(params.get("page")) + "&perPage=20",
  );
  const action = useAction();
  const [editing, setEditing] = useState<Staff | null>(null);
  const writable = canUse(admin, "post_admin_staff");
  const options = useAccessOptions(writable && editing ? "roles" : null);
  async function saved() {
    setEditing(null);
    await Promise.all([resource.reload(), refresh()]);
  }
  return (
    <div className="form-stack">
      <header className="page-heading">
        <h1>Staff</h1>
        <p>
          Manage staff accounts and role assignments. Only super admins can
          change access.
        </p>
      </header>
      {!writable && (
        <p>
          Read-only access. An active super admin is required to make changes.
        </p>
      )}
      <LoadStatus {...resource} label="Loading staff…" skeleton="list" />
      <ActionStatus action={action} />
      <div className={styles.grid}>
        {resource.data?.data.map((s) => (
          <article className="panel form-stack" key={s.id}>
            <h2>{s.fullName}</h2>
            <p>{s.email}</p>
            <p>
              {s.status === "active" ? "Active" : "Suspended"}
              {s.isSuperAdmin ? " · Super admin" : ""}
              {admin?.id === s.id ? " · You" : ""}
            </p>
            <p>Roles: {s.roles.map((r) => r.name).join(", ") || "None"}</p>
            {writable && (
              <div className="actions">
                <button
                  className="text-button"
                  disabled={action.busy}
                  onClick={() => setEditing(s)}
                >
                  Edit {s.fullName}
                </button>
                <ConfirmButton
                  label={
                    (s.status === "active" ? "Suspend " : "Activate ") +
                    s.fullName
                  }
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(async () => {
                      await api("patch_admin_staff_id", {
                        params: { id: s.id },
                        body: {
                          status:
                            s.status === "active" ? "suspended" : "active",
                        },
                      });
                      await saved();
                    })
                  }
                >
                  Change this account’s access? The API prevents suspending the
                  last active super admin.
                </ConfirmButton>
                <ConfirmButton
                  label={
                    (s.isSuperAdmin
                      ? "Remove super admin from "
                      : "Make super admin: ") + s.fullName
                  }
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(async () => {
                      await api("patch_admin_staff_id", {
                        params: { id: s.id },
                        body: { isSuperAdmin: !s.isSuperAdmin },
                      });
                      await saved();
                    })
                  }
                >
                  Super admins can manage staff access. The API prevents
                  removing the last active super admin.
                </ConfirmButton>
                <ConfirmButton
                  label={"Delete " + s.fullName}
                  disabled={action.busy || admin?.id === s.id}
                  onConfirm={() =>
                    action.run(async () => {
                      await api("delete_admin_staff_id", {
                        params: { id: s.id },
                      });
                      await saved();
                    })
                  }
                >
                  Delete this staff account? Its email remains reserved. You
                  cannot delete yourself or the last active super admin.
                </ConfirmButton>
              </div>
            )}
          </article>
        ))}
      </div>
      {resource.data && !resource.data.data.length && (
        <p>No staff accounts found.</p>
      )}
      {resource.data && <AdminPagination metadata={resource.data.metadata} />}
      {writable && (
        <>
          <LoadStatus {...options} />
          <StaffForm
            key={editing?.id ?? "new"}
            staff={editing}
            roles={options.data?.roles ?? null}
            onSaved={saved}
            onCancel={() => setEditing(null)}
          />
        </>
      )}
    </div>
  );
}
function StaffForm({
  staff,
  roles,
  onSaved,
  onCancel,
}: {
  staff: Staff | null;
  roles: Role[] | null;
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
            if (staff)
              await api("patch_admin_staff_id", {
                params: { id: staff.id },
                body: { fullName: text(f, "fullName") },
              });
            else {
              const password = f.get("password");
              if (typeof password !== "string")
                throw new Error("Enter an initial password.");
              await api("post_admin_staff", {
                body: {
                  fullName: text(f, "fullName"),
                  email: text(f, "email"),
                  password,
                },
              });
              form.reset();
            }
            await onSaved();
            action.setMessage("Staff account saved.");
          });
        }}
      >
        <h2>{staff ? "Edit staff account" : "Create staff account"}</h2>
        <Field
          name="fullName"
          label="Full name"
          required
          maxLength={120}
          defaultValue={staff?.fullName}
          error={action.fields.fullName}
          autoComplete="off"
        />
        {!staff && (
          <>
            <Field
              name="email"
              label="Staff email"
              type="email"
              required
              maxLength={254}
              error={action.fields.email}
              autoComplete="off"
            />
            <Field
              name="password"
              label="Initial password"
              type="password"
              required
              minLength={12}
              maxLength={128}
              error={action.fields.password}
              autoComplete="new-password"
            />
            <p>
              New accounts have no super admin privileges. Assign roles after
              creating the account. Password recovery is currently unavailable.
            </p>
          </>
        )}
        <ActionStatus action={action} />
        <div className="actions">
          <button className="button" disabled={action.busy}>
            {staff ? "Save staff name" : "Create staff"}
          </button>
          {staff && (
            <button className="text-button" type="button" onClick={onCancel}>
              Cancel editing
            </button>
          )}
        </div>
      </form>
      {staff && roles && (
        <AccessAssignments
          title="Staff roles"
          options={roles.map((r) => ({
            id: r.id,
            name: r.name,
            description: r.description,
          }))}
          selected={staff.roles.map((r) => r.id)}
          limit={20}
          onSave={async (roleIds) => {
            await api("put_admin_staff_id_roles", {
              params: { id: staff.id },
              body: { roleIds },
            });
            await onSaved();
          }}
        />
      )}
    </section>
  );
}
