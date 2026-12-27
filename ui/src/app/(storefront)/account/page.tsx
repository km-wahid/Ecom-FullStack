import { AccountPage } from "@/features/account/account-page";
export const metadata = { title: "Your account" };
export default function Page() {
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>Your account</h1>
      </header>
      <AccountPage />
    </div>
  );
}
