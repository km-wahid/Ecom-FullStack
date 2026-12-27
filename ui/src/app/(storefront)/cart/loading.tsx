import { PageLoading } from "@/components/ui/loading";
export default function Loading() {
  return (
    <div className="container section">
      <PageLoading label="Opening your bag…" kind="list" />
    </div>
  );
}
