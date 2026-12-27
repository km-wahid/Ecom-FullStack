import { AuthForm } from "@/features/account/auth-form";
export const metadata = { title: "Sign in" };
export default function Page() {
  return (
    <div className="container section auth-section">
      <header className="page-heading">
        <h1>Sign in</h1>
      </header>
      <AuthForm />
    </div>
  );
}
