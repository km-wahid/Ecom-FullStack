import Link from "@/components/ui/link";
import { CartContents } from "@/components/shopping/cart-contents";
export const metadata = {
  title: "Your shopping bag",
  description:
    "Review your saved shopping bag and continue to checkout review.",
};
export default function CartPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <span aria-current="page">Your bag</span>
      </nav>
      <header className="page-heading">
        <p className="eyebrow">A few good finds</p>
        <h1>Your shopping bag</h1>
        <p>A little collection of things for your everyday.</p>
      </header>
      <CartContents />
    </div>
  );
}
