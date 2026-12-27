import { CheckoutForm } from "@/features/checkout/checkout-form";
export const metadata = {
  title: "Checkout",
  description:
    "Review your delivery details and total before placing your cash-on-delivery order.",
};
export default function CheckoutPage() {
  return (
    <div className="container">
      <header className="page-heading">
        <h1>Checkout</h1>
        <p>Review your delivery details and total before placing your order.</p>
      </header>
      <CheckoutForm />
    </div>
  );
}
