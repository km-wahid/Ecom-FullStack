import type { Category } from "@/features/catalog/catalog.types";
import type { Brand, Attribute } from "@/lib/api/contracts";
export type FilterOptions = {
  categories: Category[];
  brands: Brand[];
  attributes: Attribute[];
};
import type { CatalogResult } from "@/features/catalog/catalog.types";
import { poishaToDecimal } from "@/lib/format/money";
import { Icon } from "../ui/icon";
import styles from "./catalog.module.css";
import type { FormEventHandler } from "react";

export function FilterForm({
  filters,
  query,
  basePath,
  fixedCategory,
  onApply,
}: {
  filters: FilterOptions;
  query: CatalogResult["query"];
  basePath: string;
  fixedCategory?: string;
  onApply?: FormEventHandler<HTMLFormElement>;
}) {
  return (
    <form
      action={basePath}
      onSubmit={onApply}
      className={styles.filters}
      key={JSON.stringify(query)}
    >
      {query.q && <input type="hidden" name="q" value={query.q} />}
      {query.sort && <input type="hidden" name="sort" value={query.sort} />}
      {query.collection && (
        <input type="hidden" name="collection" value={query.collection} />
      )}
      {!fixedCategory && (
        <fieldset>
          <legend>Categories</legend>
          <label>
            <input
              type="radio"
              name="category"
              value=""
              defaultChecked={!query.category}
            />
            All products
          </label>
          {filters.categories.map((category) => (
            <label key={category.slug}>
              <input
                type="radio"
                name="category"
                value={category.slug}
                defaultChecked={query.category === category.slug}
              />
              {category.name}
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>
          Price range <span className="muted">(৳)</span>
        </legend>
        <div className={styles.priceRange}>
          <label>
            <span>From</span>
            <input
              aria-label="Minimum price"
              type="number"
              name="min"
              min="0"
              max={poishaToDecimal(Number.MAX_SAFE_INTEGER)}
              step="0.01"
              placeholder="0"
              defaultValue={
                query.min === undefined ? "" : poishaToDecimal(query.min)
              }
            />
          </label>
          <span>–</span>
          <label>
            <span>To</span>
            <input
              aria-label="Maximum price"
              type="number"
              name="max"
              min="0"
              max={poishaToDecimal(Number.MAX_SAFE_INTEGER)}
              step="0.01"
              placeholder="Any"
              defaultValue={
                query.max === undefined ? "" : poishaToDecimal(query.max)
              }
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Availability</legend>
        <label>
          <input
            type="checkbox"
            name="available"
            value="true"
            defaultChecked={query.available}
          />
          In stock only
        </label>
      </fieldset>
      <label>
        Brand
        <select name="brand" defaultValue={query.brand ?? ""}>
          <option value="">All brands</option>
          {filters.brands.map((b) => (
            <option value={b.slug} key={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          name="onSale"
          value="true"
          defaultChecked={query.onSale}
        />{" "}
        On sale
      </label>
      <label>
        Minimum rating
        <select name="minRating" defaultValue={query.minRating ?? ""}>
          <option value="">Any rating</option>
          {[1, 2, 3, 4, 5].map((r) => (
            <option key={r} value={r}>
              {r} stars
            </option>
          ))}
        </select>
      </label>
      {filters.attributes.map((a) => (
        <fieldset key={a.id}>
          <legend>{a.name}</legend>
          {a.values.map((v) => (
            <label key={v.id}>
              <input
                type="checkbox"
                name="attributeValueIds"
                value={v.id}
                defaultChecked={query.attributeValueIds?.includes(String(v.id))}
              />
              {v.value}
            </label>
          ))}
        </fieldset>
      ))}
      <button type="submit" className="button button-secondary">
        Apply filters <Icon name="arrow" size={15} />
      </button>
    </form>
  );
}
