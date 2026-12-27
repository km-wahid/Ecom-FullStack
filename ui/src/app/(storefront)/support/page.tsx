import { NewTicket } from "@/features/support/support";
export const metadata = { title: "Customer support" };
export default function Page() {
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>Customer support</h1>
      </header>
      <NewTicket />
    </div>
  );
}
