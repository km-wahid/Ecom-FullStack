import { useState } from "react";

export function ProductImage({
  src,
  alt,
  sizes = "(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw",
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = src.trim();
  return !source || failedSource === source ? (
    <div
      className="image-fallback"
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt}
    >
      Image unavailable
    </div>
  ) : (
    <img
      src={source}
      alt={alt}

      sizes={sizes}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? "eager" : "lazy"}
      className={className}
      onError={() => setFailedSource(source)}
    />
  );
}
