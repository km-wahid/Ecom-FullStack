import styles from "./loading.module.css";

export function Spinner() {
  return <span className={styles.spinner} aria-hidden="true" />;
}
export function LoadingIndicator({ label = "Loading…" }: { label?: string }) {
  return (
    <div className={styles.status} role="status">
      <Spinner />
      <span>{label}</span>
    </div>
  );
}
export function ProgressBar({
  label = "Loading…",
  fixed = false,
}: {
  label?: string;
  fixed?: boolean;
}) {
  return (
    <span
      className={`${styles.track} ${fixed ? styles.fixed : ""}`}
      role="progressbar"
      aria-label={label}
    />
  );
}
export type SkeletonKind = "products" | "detail" | "list" | "form";
export function LoadingSkeleton({
  label = "Loading content…",
  kind = "list",
}: {
  label?: string;
  kind?: SkeletonKind;
}) {
  return (
    <section className={styles.placeholder} aria-label={label}>
      <LoadingIndicator label={label} />
      <div className={styles[kind]} aria-hidden="true">
        {kind === "detail" ? (
          <>
            <div className={`skeleton ${styles.photo}`} />
            <div className={styles.lines}>
              <div className={`skeleton ${styles.title}`} />
              <div className={`skeleton ${styles.line}`} />
              <div className={`skeleton ${styles.field}`} />
              <div className={`skeleton ${styles.field}`} />
            </div>
          </>
        ) : (
          Array.from({ length: kind === "products" ? 4 : 3 }, (_, index) => (
            <div key={index} className={styles.item}>
              {kind === "products" && (
                <div className={`skeleton ${styles.photo}`} />
              )}
              <div
                className={`skeleton ${kind === "form" ? styles.field : styles.line}`}
              />
              {kind === "products" && (
                <div className={`skeleton ${styles.short}`} />
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
export function PageLoading({
  label = "Loading page…",
  kind = "products",
}: {
  label?: string;
  kind?: SkeletonKind;
}) {
  return (
    <>
      <ProgressBar label={label} fixed />
      <LoadingSkeleton label={label} kind={kind} />
    </>
  );
}
