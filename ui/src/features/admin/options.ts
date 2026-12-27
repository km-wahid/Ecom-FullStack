"use client";
import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import type { Category, Brand, Attribute } from "@/lib/api/contracts";
import { useAdmin } from "./session";
import { canUse } from "./permissions";
export type CatalogOptions = {
  categories: Category[];
  brands: Brand[];
  attributes: Attribute[];
};
export function useCatalogOptions(
  scope: "categories" | "products" = "products",
) {
  const { admin } = useAdmin();
  const [data, setData] = useState<CatalogOptions | null>(null),
    [error, setError] = useState("");
  const reload = useCallback(
    (signal?: AbortSignal) =>
      Promise.all([
        allPages((page) =>
          api(
            canUse(admin, "get_admin_categories")
              ? "get_admin_categories"
              : "get_categories",
            {
              query: new URLSearchParams({
                page: String(page),
                perPage: "100",
              }),
              signal,
            },
          ),
        ),
        scope === "products"
          ? allPages((page) =>
              api(
                canUse(admin, "get_admin_brands")
                  ? "get_admin_brands"
                  : "get_brands",
                {
                  query: new URLSearchParams({
                    page: String(page),
                    perPage: "100",
                  }),
                  signal,
                },
              ),
            )
          : Promise.resolve<Brand[]>([]),
        scope === "products"
          ? allPages((page) =>
              api(
                canUse(admin, "get_admin_attributes")
                  ? "get_admin_attributes"
                  : "get_attributes",
                {
                  query: new URLSearchParams({
                    page: String(page),
                    perPage: "100",
                  }),
                  signal,
                },
              ),
            )
          : Promise.resolve<Attribute[]>([]),
      ])
        .then(([categories, brands, attributes]) => {
          if (!signal?.aborted) {
            setData({ categories, brands, attributes });
            setError("");
          }
        })
        .catch((e) => {
          if (!signal?.aborted) setError(errorMessage(e));
        }),
    [scope, admin],
  );
  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);
  return { data, error, loading: !data && !error, reload };
}
