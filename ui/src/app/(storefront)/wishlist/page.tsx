import { WishlistContents } from "@/features/wishlist/wishlist-page";
export const metadata = {
  title: "Your favourites",
  description: "Keep your favourite ChinaShop finds together.",
};
export default function WishlistPage() {
  return (
    <div className="container">
      <header className="page-heading">
        <p className="eyebrow">Worth coming back to</p>
        <h1>Your favourites</h1>
        <p>Good finds you’ve saved for another day.</p>
      </header>
      <WishlistContents />
    </div>
  );
}
