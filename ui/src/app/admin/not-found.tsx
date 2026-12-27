import Link from "@/components/ui/link";
export default function NotFound() {
  return (
    <section className="panel form-stack">
      <h1>This admin page could not be found.</h1>
      <Link href="/admin/products" className="button">
        Back to products
      </Link>
    </section>
  );
}
