import { OwnReviews } from "@/features/reviews/own-reviews";
export const metadata = { title: "My reviews" };
export default function Page() {
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>My reviews</h1>
      </header>
      <OwnReviews />
    </div>
  );
}
