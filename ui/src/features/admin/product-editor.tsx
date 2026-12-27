import { Allowed } from "./session";
import { useRouter } from "@/routing/navigation";
import { api } from "@/lib/api/client";
import {
  ActionStatus,
  LoadStatus,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { AdminAccess } from "./session";
import { ProductForm } from "./product-form";
import { ProductOptions } from "./product-options";
import { Variants } from "./variants";
import { ProductImages } from "./images";
import { ConfirmButton } from "./primitives";
import { useCatalogOptions } from "./options";
export function ProductEditor({ id }: { id?: string }) {
  return (
    <AdminAccess
      operation={id ? "get_admin_products_id" : "post_admin_products"}
    >
      {id ? <ExistingProduct id={id} /> : <NewProduct />}
    </AdminAccess>
  );
}
function NewProduct() {
  const options = useCatalogOptions();
  return (
    <div className="form-stack">
      <h1>Create product</h1>
      <LoadStatus {...options} label="Loading catalog options…" />
      {options.data && <ProductForm options={options.data} />}
    </div>
  );
}
function ExistingProduct({ id }: { id: string }) {
  const resource = useResource("get_admin_products_id", { id }),
    options = useCatalogOptions(),
    action = useAction(),
    router = useRouter(),
    product = resource.data?.data.product;
  return (
    <div className="form-stack">
      <LoadStatus {...resource} label="Loading product…" skeleton="detail" />
      <LoadStatus {...options} />
      <ActionStatus action={action} />
      {product && options.data && (
        <>
          <header className="page-heading">
            <h1>{product.name}</h1>
            <p>Status: {product.status}</p>
          </header>
          <Allowed operation="patch_admin_products_id">
            <ProductForm
              key={product.id}
              product={product}
              options={options.data}
              reload={resource.reload}
            />
          </Allowed>
          <Allowed operation="put_admin_products_id_attributes">
            <ProductOptions
              key={JSON.stringify(product.attributes)}
              product={product}
              options={options.data}
              reload={resource.reload}
            />
          </Allowed>
          <Variants product={product} reload={resource.reload} />
          <ProductImages product={product} reload={resource.reload} />
          <Allowed operation="delete_admin_products_id">
            <section className="panel form-stack">
              <h2>Remove product</h2>
              <ConfirmButton
                label="Remove product"
                disabled={action.busy}
                onConfirm={() =>
                  action.run(async () => {
                    await api("delete_admin_products_id", {
                      params: { id: product.id },
                    });
                    router.push("/admin/products");
                  })
                }
              >
                Archive and remove this product from the catalog? Its URL slug
                and variant SKUs remain reserved. This action cannot be undone
                here.
              </ConfirmButton>
            </section>
          </Allowed>
        </>
      )}
    </div>
  );
}
