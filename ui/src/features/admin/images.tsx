import { Allowed, useAdmin } from "./session";
import type { AdminProduct, ProductImage } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import {
  Field,
  ActionStatus,
  text,
  useAction,
} from "@/components/forms/remote";
import { reordered, uploadFields } from "./inputs";
import { ConfirmButton } from "./primitives";
import styles from "./admin.module.css";
export function ProductImages({
  product,
  reload,
}: {
  product: AdminProduct;
  reload: () => Promise<void>;
}) {
  const { admin } = useAdmin();
  const action = useAction(),
    images = [...product.images].sort((a, b) => a.sortOrder - b.sortOrder),
    ids = images.map((i) => i.id);
  return (
    <section className="panel form-stack">
      <h2>Product images</h2>
      <p>
        JPEG, PNG or WebP, up to 5 MB each. The first image is primary. Maximum
        20 images.
      </p>
      <ActionStatus action={action} pendingLabel="Updating product images…" />
      {images.map((image, index) => (
        <article key={JSON.stringify(image)} className="panel form-stack">
          {(admin?.isSuperAdmin ||
            admin?.permissions.includes("product_image.view")) && (
            <div className={styles.image}>
              <img
                src={
                  "/api/v1/admin/products/" +
                  product.id +
                  "/images/" +
                  image.id +
                  "/content"
                }
                alt={image.altText}

                sizes="160px"
              />
            </div>
          )}
          {index === 0 && <p>Primary image</p>}
          <Allowed operation="patch_admin_products_id_images_imageId">
            <ImageForm product={product} image={image} reload={reload} />
          </Allowed>
          <div className="actions">
            <Allowed operation="put_admin_products_id_images_order">
              <button
                className="text-button"
                disabled={action.busy || index === 0}
                onClick={() =>
                  void action.run(async () => {
                    await api("put_admin_products_id_images_order", {
                      params: { id: product.id },
                      body: { imageIds: reordered(ids, index, -1) },
                    });
                    await reload();
                  })
                }
              >
                Move image {index + 1} up
              </button>
            </Allowed>
            <Allowed operation="put_admin_products_id_images_order">
              <button
                className="text-button"
                disabled={action.busy || index === images.length - 1}
                onClick={() =>
                  void action.run(async () => {
                    await api("put_admin_products_id_images_order", {
                      params: { id: product.id },
                      body: { imageIds: reordered(ids, index, 1) },
                    });
                    await reload();
                  })
                }
              >
                Move image {index + 1} down
              </button>
            </Allowed>
            <Allowed operation="delete_admin_products_id_images_imageId">
              <ConfirmButton
                label={"Delete image " + (index + 1)}
                disabled={action.busy}
                onConfirm={() =>
                  action.run(async () => {
                    await api("delete_admin_products_id_images_imageId", {
                      params: { id: product.id, imageId: image.id },
                    });
                    await reload();
                  })
                }
              >
                Delete this image and its stored file? This cannot be undone
                here.
              </ConfirmButton>
            </Allowed>
          </div>
        </article>
      ))}
      {images.length < 20 && (
        <Allowed operation="post_admin_products_id_images">
          <ImageForm product={product} reload={reload} />
        </Allowed>
      )}
    </section>
  );
}
function ImageForm({
  product,
  image,
  reload,
}: {
  product: AdminProduct;
  image?: ProductImage;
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
          if (image)
            await api("patch_admin_products_id_images_imageId", {
              params: { id: product.id, imageId: image.id },
              body: {
                altText: text(f, "altText"),
                variantId: text(f, "variantId")
                  ? Number(f.get("variantId"))
                  : null,
              },
            });
          else
            await api("post_admin_products_id_images", {
              params: { id: product.id },
              form: uploadFields(f),
            });
          await reload();
          form.reset();
          action.setMessage("Image saved.");
        });
      }}
    >
      {!image && (
        <Field
          name="image"
          label="Image file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          error={action.fields.image}
        />
      )}
      <Field
        name="altText"
        label="Image description"
        required
        maxLength={250}
        defaultValue={image?.altText}
        error={action.fields.altText}
      />
      <label className="field">
        Variant association
        <select name="variantId" defaultValue={image?.variantId ?? ""}>
          <option value="">All variants</option>
          {product.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.sku}
            </option>
          ))}
        </select>
      </label>
      <ActionStatus action={action} pendingLabel="Updating product images…" />
      <button className="button button-secondary" disabled={action.busy}>
        {image ? "Save image details" : "Upload image"}
      </button>
    </form>
  );
}
