import { useRouter } from "@/routing/navigation";
import type { AdminProduct } from "@/lib/api/contracts";
import { api, ApiError } from "@/lib/api/client";
import {
  Field,
  ActionStatus,
  text,
  useAction,
} from "@/components/forms/remote";
import type { CatalogOptions } from "./options";
import { VariantFields } from "./variant-fields";
import { variantInput } from "./inputs";
import styles from "./admin.module.css";
import { useAdmin } from "./session";
import { canUse } from "./permissions";
export function ProductForm({
  product,
  options,
  reload,
}: {
  product?: AdminProduct;
  options: CatalogOptions;
  reload?: () => Promise<void>;
}) {
  const { admin } = useAdmin();
  const action = useAction(),
    router = useRouter();
  return (
    <form
      className={"panel form-stack " + styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        void action.run(async () => {
          const keywords = text(f, "keywords"),
            body = {
              name: text(f, "name"),
              slug: text(f, "slug"),
              categoryId: Number(f.get("categoryId")),
              brandId: text(f, "brandId") ? Number(f.get("brandId")) : null,
              summary: text(f, "summary") || null,
              description: text(f, "description") || null,
              seoTitle: text(f, "seoTitle") || null,
              seoDescription: text(f, "seoDescription") || null,
              ...(keywords ? { keywords } : {}),
            };
          if (product?.keywords && !keywords)
            throw new ApiError(
              422,
              "Keywords cannot be cleared by the current API.",
              {
                keywords:
                  "Enter at least one keyword; the API does not accept an empty keywords value.",
              },
            );
          if (product) {
            const status = [
              "draft",
              "published",
              "unpublished",
              "archived",
            ].find((s) => s === f.get("status"));
            if (
              status === "draft" ||
              status === "published" ||
              status === "unpublished" ||
              status === "archived"
            )
              await api("patch_admin_products_id", {
                params: { id: product.id },
                body: { ...body, status },
              });
            else
              throw new ApiError(422, "Choose a valid publication status.", {
                status: "Choose one of the listed statuses.",
              });
            if (reload) await reload();
            action.setMessage("Product saved.");
          } else {
            const result = await api("post_admin_products", {
              body: { ...body, variants: [variantInput(f)] },
            });
            if (canUse(admin, "get_admin_products_id"))
              router.push("/admin/products/" + result.data.product.id);
            else {
              form.reset();
              action.setMessage("Product created.");
            }
          }
        });
      }}
    >
      <h2>{product ? "Product details" : "Create a draft product"}</h2>
      <Field
        name="name"
        label="Product name"
        required
        maxLength={200}
        defaultValue={product?.name}
        error={action.fields.name}
      />
      <Field
        name="slug"
        label="Product URL slug"
        required
        maxLength={220}
        defaultValue={product?.slug}
        error={action.fields.slug}
      />
      <label className="field">
        Category
        <select
          name="categoryId"
          defaultValue={product?.categoryId ?? ""}
          required
          aria-invalid={!!action.fields.categoryId}
        >
          <option value="">Choose a category</option>
          {product &&
            !options.categories.some((c) => c.id === product.categoryId) && (
              <option value={product.categoryId}>
                Current category #{product.categoryId}
              </option>
            )}
          {options.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.isVisible ? "" : " (hidden)"}
            </option>
          ))}
        </select>
        {action.fields.categoryId && (
          <span className="field-error">{action.fields.categoryId}</span>
        )}
      </label>
      <label className="field">
        Brand
        <select name="brandId" defaultValue={product?.brandId ?? ""}>
          <option value="">No brand</option>
          {product?.brandId &&
            !options.brands.some((b) => b.id === product.brandId) && (
              <option value={product.brandId}>
                Current brand #{product.brandId}
              </option>
            )}
          {options.brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.isActive ? "" : " (inactive)"}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Summary
        <textarea
          name="summary"
          maxLength={2000}
          defaultValue={product?.summary ?? ""}
        />
      </label>
      <label className="field">
        Description
        <textarea
          name="description"
          rows={8}
          maxLength={50000}
          defaultValue={product?.description ?? ""}
        />
      </label>
      <Field
        name="keywords"
        label="Search keywords (optional)"
        maxLength={2000}
        defaultValue={product?.keywords}
        error={action.fields.keywords}
      />
      <Field
        name="seoTitle"
        label="Search title (optional)"
        maxLength={180}
        defaultValue={product?.seoTitle ?? ""}
        error={action.fields.seoTitle}
      />
      <Field
        name="seoDescription"
        label="Search description (optional)"
        maxLength={320}
        defaultValue={product?.seoDescription ?? ""}
        error={action.fields.seoDescription}
      />
      {product ? (
        <label className="field">
          Publication status
          <select name="status" defaultValue={product.status}>
            {["draft", "published", "unpublished", "archived"].map((s) => (
              <option value={s} key={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <fieldset className="form-stack">
          <legend>First variant</legend>
          <p>
            New products start as drafts with zero stock. Add more variants
            after saving, and adjust stock through Inventory.
          </p>
          <VariantFields errors={action.fields} initial />
        </fieldset>
      )}
      <ActionStatus action={action} />
      <button
        className="button"
        disabled={action.busy || (!product && !options.categories.length)}
      >
        {action.busy
          ? "Saving…"
          : product
            ? "Save product"
            : "Create draft product"}
      </button>
      {!product && !options.categories.length && (
        <p>Create a category before adding a product.</p>
      )}
    </form>
  );
}
