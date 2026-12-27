import { Addresses } from "@/features/account/addresses";
export const metadata = { title: "Saved addresses" };
export default function Page() {
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>Saved addresses</h1>
      </header>
      <Addresses />
    </div>
  );
}
