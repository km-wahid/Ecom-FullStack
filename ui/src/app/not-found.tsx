import Link from "@/components/ui/link";
export default function NotFound() {
  return (
    <div className="container empty-state">
      <p className="eyebrow">A little off the beaten path</p>
      <h1>We couldn’t find that page.</h1>
      <p>
        The product or page may have moved. There are more good things waiting
        in the collection.
      </p>
      <Link className="button" href="/shop">
        Back to the collection
      </Link>
    </div>
  );
}
