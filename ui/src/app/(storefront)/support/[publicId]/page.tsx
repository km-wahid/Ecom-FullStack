import { notFound } from "@/routing/navigation";
import { Ticket } from "@/features/support/ticket";
export const metadata = {
  title: "Support ticket",
  referrer: "no-referrer" as const,
};
export async function loadPage({
  params,
}: {
  params: Record<string, string>;
}) {
  const { publicId } = params;
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      publicId,
    )
  )
    notFound();
  return (
    <div className="container section">
      <header className="page-heading">
        <h1>Your support ticket</h1>
      </header>
      <Ticket id={publicId} />
    </div>
  );
}
