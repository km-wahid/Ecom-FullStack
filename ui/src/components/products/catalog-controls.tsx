import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "@/routing/navigation";
import type { CatalogQuery } from "@/features/catalog/catalog.types";
import { Dialog } from "../ui/dialog";
import { Icon } from "../ui/icon";
import { FilterForm, type FilterOptions } from "./filter-form";
import styles from "./catalog.module.css";

export function CatalogControls({ query }: { query: CatalogQuery }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className={styles.sort}>
      Sort by{" "}
      <select
        aria-label="Sort products"
        value={query.sort === "curated" ? "newest" : (query.sort ?? "newest")}
        onChange={(event) => {
          const next = new URLSearchParams(params.toString());
          next.set("sort", event.target.value);
          next.delete("page");
          router.push(`${pathname}?${next}`);
        }}
      >
        <option value="oldest">Oldest first</option>
        <option value="name">Name</option>
        <option value="best_selling">Best selling</option>
        <option value="rating_desc">Top rated</option>
        <option value="newest">Newest arrivals</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </select>
    </label>
  );
}

export function MobileFilters({
  filters,
  query,
  basePath,
  fixedCategory,
}: {
  filters: FilterOptions;
  query: CatalogQuery;
  basePath: string;
  fixedCategory?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button className={styles.mobileFilter} onClick={() => setOpen(true)}>
        <Icon name="sliders" size={16} />
        Filters
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Filter products"
      >
        <FilterForm
          filters={filters}
          query={query}
          basePath={basePath}
          fixedCategory={fixedCategory}
          onApply={(event) => {
            event.preventDefault();
            const params = new URLSearchParams();
            for (const [key, value] of new FormData(event.currentTarget)) {
              if (typeof value === "string" && value) params.append(key, value);
            }
            router.push(`${basePath}?${params.toString()}`);
            setOpen(false);
          }}
        />
      </Dialog>
    </>
  );
}
