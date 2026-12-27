import { useAdmin } from "./session";
import { canUse } from "./permissions";
import { Allowed } from "./session";
import { useSearchParams } from "@/routing/navigation";
import type { Attribute, AttributeValue } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import {
  Field,
  ActionStatus,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { AdminAccess } from "./session";
import { adminPage } from "./permissions";
import { AdminPagination, ConfirmButton } from "./primitives";
import { reordered } from "./inputs";
export function Attributes() {
  const { admin } = useAdmin();
  if (
    !canUse(admin, "get_admin_attributes") &&
    canUse(admin, "post_admin_attributes")
  )
    return <AttributeForm reload={async () => {}} />;
  return (
    <AdminAccess operation="get_admin_attributes">
      <AttributeManager />
    </AdminAccess>
  );
}
function AttributeManager() {
  const search = useSearchParams(),
    resource = useResource(
      "get_admin_attributes",
      undefined,
      "page=" + adminPage(search.get("page")) + "&perPage=20",
    );
  return (
    <div className="form-stack">
      <h1>Product attributes</h1>
      <p>
        Define options such as colour or size, then declare allowed values on
        each product.
      </p>
      <LoadStatus {...resource} />
      {resource.data?.data.map((a) => (
        <AttributeEditor
          key={JSON.stringify(a)}
          attribute={a}
          reload={resource.reload}
        />
      ))}
      {resource.data && !resource.data.data.length && <p>No attributes yet.</p>}
      {resource.data && <AdminPagination metadata={resource.data.metadata} />}
      <Allowed operation="post_admin_attributes">
        <AttributeForm reload={resource.reload} />
      </Allowed>
    </div>
  );
}
function AttributeForm({
  attribute,
  reload,
}: {
  attribute?: Attribute;
  reload: () => Promise<void>;
}) {
  const action = useAction();
  return (
    <form
      className="form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          f = new FormData(form);
        void action.run(async () => {
          const body = { name: text(f, "name"), slug: text(f, "slug") };
          if (attribute)
            await api("patch_admin_attributes_id", {
              params: { id: attribute.id },
              body,
            });
          else await api("post_admin_attributes", { body });
          await reload();
          form.reset();
          action.setMessage("Attribute saved.");
        });
      }}
    >
      <h2>{attribute ? "Edit " + attribute.name : "Create attribute"}</h2>
      <Field
        name="name"
        label="Attribute name"
        required
        maxLength={120}
        defaultValue={attribute?.name}
        error={action.fields.name}
      />
      <Field
        name="slug"
        label="Attribute slug"
        required
        maxLength={120}
        defaultValue={attribute?.slug}
        error={action.fields.slug}
      />
      <ActionStatus action={action} />
      <button className="button" disabled={action.busy}>
        Save attribute
      </button>
    </form>
  );
}
function AttributeEditor({
  attribute,
  reload,
}: {
  attribute: Attribute;
  reload: () => Promise<void>;
}) {
  const action = useAction();
  const ids = attribute.values.map((v) => v.id);
  return (
    <section className="panel form-stack">
      <h2>{attribute.name}</h2>
      <Allowed operation="patch_admin_attributes_id">
        <AttributeForm attribute={attribute} reload={reload} />
      </Allowed>
      <Allowed operation="delete_admin_attributes_id">
        <ConfirmButton
          label={"Delete attribute " + attribute.name}
          disabled={action.busy}
          onConfirm={() =>
            action.run(async () => {
              await api("delete_admin_attributes_id", {
                params: { id: attribute.id },
              });
              await reload();
            })
          }
        >
          The API only deletes unused attributes. Existing product options are
          not silently removed.
        </ConfirmButton>
      </Allowed>
      <h3>Allowed values</h3>
      <ActionStatus action={action} />
      {attribute.values.map((v, index) => (
        <div className="panel form-stack" key={v.id}>
          <p>{v.value}</p>
          <Allowed operation="patch_admin_attributes_id_values_valueId">
            <ValueForm attribute={attribute} value={v} reload={reload} />
          </Allowed>
          <div className="actions">
            <Allowed operation="put_admin_attributes_id_values_order">
              <button
                className="text-button"
                disabled={action.busy || index === 0}
                onClick={() =>
                  void action.run(async () => {
                    await api("put_admin_attributes_id_values_order", {
                      params: { id: attribute.id },
                      body: { valueIds: reordered(ids, index, -1) },
                    });
                    await reload();
                  })
                }
              >
                Move {v.value} up
              </button>
            </Allowed>
            <Allowed operation="put_admin_attributes_id_values_order">
              <button
                className="text-button"
                disabled={action.busy || index === ids.length - 1}
                onClick={() =>
                  void action.run(async () => {
                    await api("put_admin_attributes_id_values_order", {
                      params: { id: attribute.id },
                      body: { valueIds: reordered(ids, index, 1) },
                    });
                    await reload();
                  })
                }
              >
                Move {v.value} down
              </button>
            </Allowed>
            <Allowed operation="delete_admin_attributes_id_values_valueId">
              <ConfirmButton
                label={"Delete value " + v.value}
                disabled={action.busy}
                onConfirm={() =>
                  action.run(async () => {
                    await api("delete_admin_attributes_id_values_valueId", {
                      params: { id: attribute.id, valueId: v.id },
                    });
                    await reload();
                  })
                }
              >
                Delete this unused option value? The API rejects removal if a
                product uses it.
              </ConfirmButton>
            </Allowed>
          </div>
        </div>
      ))}
      <Allowed operation="post_admin_attributes_id_values">
        <ValueForm attribute={attribute} reload={reload} />
      </Allowed>
    </section>
  );
}
function ValueForm({
  attribute,
  value,
  reload,
}: {
  attribute: Attribute;
  value?: AttributeValue;
  reload: () => Promise<void>;
}) {
  const action = useAction();
  return (
    <form
      className="form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          f = new FormData(form);
        void action.run(async () => {
          const body = { value: text(f, "value") };
          if (value)
            await api("patch_admin_attributes_id_values_valueId", {
              params: { id: attribute.id, valueId: value.id },
              body,
            });
          else
            await api("post_admin_attributes_id_values", {
              params: { id: attribute.id },
              body,
            });
          await reload();
          form.reset();
        });
      }}
    >
      <Field
        name={"value"}
        label={
          value ? "Rename " + value.value : "New " + attribute.name + " value"
        }
        required
        maxLength={120}
        defaultValue={value?.value}
        error={action.fields.value}
      />
      <ActionStatus action={action} />
      <button className="button button-secondary" disabled={action.busy}>
        {value ? "Save value" : "Add value"}
      </button>
    </form>
  );
}
