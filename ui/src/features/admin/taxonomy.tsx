import { useAdmin } from "./session";
import { canUse } from "./permissions";
import { Allowed } from "./session";
import { useState } from "react";
import { useSearchParams } from "@/routing/navigation";
import { api } from "@/lib/api/client";
import type { Brand, Category } from "@/lib/api/contracts";
import {
  ActionStatus,
  Field,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { AdminAccess } from "./session";
import { AdminPagination, ConfirmButton } from "./primitives";
import { adminPage } from "./permissions";
import { integerInput } from "./inputs";
import { useCatalogOptions } from "./options";
export function Categories() {
  const { admin } = useAdmin();
  if (
    !canUse(admin, "get_admin_categories") &&
    canUse(admin, "post_admin_categories")
  )
    return <CreateCategory />;
  return (
    <AdminAccess operation="get_admin_categories">
      <CategoryManager />
    </AdminAccess>
  );
}
function CategoryManager() {
  const params = useSearchParams(),
    resource = useResource(
      "get_admin_categories",
      undefined,
      "page=" + adminPage(params.get("page")) + "&perPage=20",
    ),
    options = useCatalogOptions("categories"),
    action = useAction(),
    [editing, setEditing] = useState<Category | null>(null);
  return (
    <div className="form-stack">
      <h1>Categories</h1>
      <LoadStatus {...resource} />
      <ActionStatus action={action} />
      <div className="link-grid">
        {resource.data?.data.map((c) => (
          <article className="panel" key={c.id}>
            <h2>{c.name}</h2>
            <p>
              {c.slug} · {c.isVisible ? "Visible" : "Hidden"}
            </p>
            <div className="actions">
              <Allowed operation="patch_admin_categories_id">
                <button className="text-button" onClick={() => setEditing(c)}>
                  Edit {c.name}
                </button>
              </Allowed>
              <Allowed operation="delete_admin_categories_id">
                <ConfirmButton
                  label={"Delete " + c.name}
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(async () => {
                      await api("delete_admin_categories_id", {
                        params: { id: c.id },
                      });
                      await resource.reload();
                      await options.reload();
                      if (editing?.id === c.id) setEditing(null);
                    })
                  }
                >
                  Delete this category? Its slug remains reserved. The API will
                  reject deletion while children or products still reference it.
                </ConfirmButton>
              </Allowed>
            </div>
          </article>
        ))}
      </div>
      {resource.data && !resource.data.data.length && <p>No categories yet.</p>}
      {resource.data && <AdminPagination metadata={resource.data.metadata} />}
      <LoadStatus {...options} />
      {options.data && (
        <Allowed
          operation={
            editing ? "patch_admin_categories_id" : "post_admin_categories"
          }
        >
          <CategoryForm
            key={editing?.id ?? "new"}
            category={editing}
            categories={options.data.categories}
            onCancel={() => setEditing(null)}
            onSaved={async () => {
              setEditing(null);
              await resource.reload();
              await options.reload();
            }}
          />
        </Allowed>
      )}
    </div>
  );
}
function CategoryForm({
  category,
  categories,
  onSaved,
  onCancel,
}: {
  category: Category | null;
  categories: Category[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const action = useAction();
  return (
    <form
      className="panel form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          f = new FormData(form);
        void action.run(async () => {
          const parent = text(f, "parentId");
          const body = {
            name: text(f, "name"),
            slug: text(f, "slug"),
            parentId: parent ? Number(parent) : null,
            description: text(f, "description") || null,
            isVisible: f.has("isVisible"),
            sortOrder: integerInput(text(f, "sortOrder") || "0", "sortOrder"),
            seoTitle: text(f, "seoTitle") || null,
            seoDescription: text(f, "seoDescription") || null,
          };
          if (category)
            await api("patch_admin_categories_id", {
              params: { id: category.id },
              body,
            });
          else await api("post_admin_categories", { body });
          await onSaved();
          form.reset();
          action.setMessage("Category saved.");
        });
      }}
    >
      <h2>{category ? "Edit category" : "Create category"}</h2>
      <Field
        name="name"
        label="Category name"
        required
        maxLength={150}
        defaultValue={category?.name}
        error={action.fields.name}
      />
      <Field
        name="slug"
        label="Category URL slug"
        required
        maxLength={180}
        defaultValue={category?.slug}
        error={action.fields.slug}
      />
      <label className="field">
        Parent category
        <select name="parentId" defaultValue={category?.parentId ?? ""}>
          <option value="">No parent</option>
          {categories
            .filter((c) => c.id !== category?.id)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      <label className="field">
        Description
        <textarea
          name="description"
          defaultValue={category?.description ?? ""}
          maxLength={10000}
        />
      </label>
      <Field
        name="sortOrder"
        label="Display order"
        type="number"
        defaultValue={String(category?.sortOrder ?? 0)}
        error={action.fields.sortOrder}
      />
      <Field
        name="seoTitle"
        label="Search title (optional)"
        maxLength={180}
        defaultValue={category?.seoTitle ?? ""}
        error={action.fields.seoTitle}
      />
      <Field
        name="seoDescription"
        label="Search description (optional)"
        maxLength={320}
        defaultValue={category?.seoDescription ?? ""}
        error={action.fields.seoDescription}
      />
      <label>
        <input
          type="checkbox"
          name="isVisible"
          defaultChecked={category?.isVisible ?? true}
        />{" "}
        Visible
      </label>
      <ActionStatus action={action} />
      <div className="actions">
        <button className="button" disabled={action.busy}>
          Save category
        </button>
        {category && (
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel editing
          </button>
        )}
      </div>
    </form>
  );
}
export function Brands() {
  const { admin } = useAdmin();
  if (!canUse(admin, "get_admin_brands") && canUse(admin, "post_admin_brands"))
    return (
      <BrandForm brand={null} onCancel={() => {}} onSaved={async () => {}} />
    );
  return (
    <AdminAccess operation="get_admin_brands">
      <BrandManager />
    </AdminAccess>
  );
}
function BrandManager() {
  const params = useSearchParams(),
    resource = useResource(
      "get_admin_brands",
      undefined,
      "page=" + adminPage(params.get("page")) + "&perPage=20",
    ),
    action = useAction(),
    [editing, setEditing] = useState<Brand | null>(null);
  return (
    <div className="form-stack">
      <h1>Brands</h1>
      <LoadStatus {...resource} />
      <ActionStatus action={action} />
      <div className="link-grid">
        {resource.data?.data.map((b) => (
          <article className="panel" key={b.id}>
            <h2>{b.name}</h2>
            <p>
              {b.slug} · {b.isActive ? "Active" : "Inactive"}
            </p>
            <div className="actions">
              <Allowed operation="patch_admin_brands_id">
                <button className="text-button" onClick={() => setEditing(b)}>
                  Edit {b.name}
                </button>
              </Allowed>
              {b.isActive && (
                <Allowed operation="delete_admin_brands_id">
                  <ConfirmButton
                    label={"Deactivate " + b.name}
                    disabled={action.busy}
                    onConfirm={() =>
                      action.run(async () => {
                        await api("delete_admin_brands_id", {
                          params: { id: b.id },
                        });
                        await resource.reload();
                        if (editing?.id === b.id) setEditing(null);
                      })
                    }
                  >
                    Deactivate this brand? Existing product references are
                    preserved.
                  </ConfirmButton>
                </Allowed>
              )}
            </div>
          </article>
        ))}
      </div>
      {resource.data && !resource.data.data.length && <p>No brands yet.</p>}
      {resource.data && <AdminPagination metadata={resource.data.metadata} />}
      <Allowed
        operation={editing ? "patch_admin_brands_id" : "post_admin_brands"}
      >
        <BrandForm
          key={editing?.id ?? "new"}
          brand={editing}
          onSaved={async () => {
            setEditing(null);
            await resource.reload();
          }}
          onCancel={() => setEditing(null)}
        />
      </Allowed>
    </div>
  );
}
function BrandForm({
  brand,
  onSaved,
  onCancel,
}: {
  brand: Brand | null;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const action = useAction();
  return (
    <form
      className="panel form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          f = new FormData(form);
        void action.run(async () => {
          const body = {
            name: text(f, "name"),
            slug: text(f, "slug"),
            isActive: f.has("isActive"),
          };
          if (brand)
            await api("patch_admin_brands_id", {
              params: { id: brand.id },
              body,
            });
          else await api("post_admin_brands", { body });
          await onSaved();
          form.reset();
          action.setMessage("Brand saved.");
        });
      }}
    >
      <h2>{brand ? "Edit brand" : "Create brand"}</h2>
      <Field
        name="name"
        label="Brand name"
        required
        maxLength={120}
        defaultValue={brand?.name}
        error={action.fields.name}
      />
      <Field
        name="slug"
        label="Brand URL slug"
        required
        maxLength={150}
        defaultValue={brand?.slug}
        error={action.fields.slug}
      />
      <label>
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={brand?.isActive ?? true}
        />{" "}
        Active
      </label>
      <ActionStatus action={action} />
      <div className="actions">
        <button className="button" disabled={action.busy}>
          Save brand
        </button>
        {brand && (
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel editing
          </button>
        )}
      </div>
    </form>
  );
}

function CreateCategory() {
  const options = useCatalogOptions("categories");
  return (
    <>
      <LoadStatus {...options} />
      {options.data && (
        <CategoryForm
          category={null}
          categories={options.data.categories}
          onCancel={() => {}}
          onSaved={options.reload}
        />
      )}
    </>
  );
}
