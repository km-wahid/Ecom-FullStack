import { OwnTickets } from "@/features/support/own-tickets";
export const metadata = { title: "My support tickets" };
export default function Page() {
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>My support tickets</h1>
      </header>
      <OwnTickets />
    </div>
  );
}
