import { PageLoading } from "@/components/ui/loading";
export default function Loading() {
  return (
    <div className="container section">
      <PageLoading label="Preparing your checkout…" kind="form" />
    </div>
  );
}
