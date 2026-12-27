import { notFound } from "@/routing/navigation";
import { validId } from "@/features/admin/permissions";
import { ProductEditor } from "@/features/admin/product-editor";
export const metadata = { title: "Edit product" };
export async function loadPage({
  params,
}: {
  params: Record<string, string>;
}) {
  const { id } = params;
  if (!validId(id)) notFound();
  return <ProductEditor id={id} />;
}
