import { AuthForm } from "@/features/account/auth-form";
export const metadata = { title: "Create account" };
export default function Page() {
  return (
    <div className="container section auth-section">
      <header className="page-heading">
        <h1>Create account</h1>
      </header>
      <AuthForm signup />
    </div>
  );
}
