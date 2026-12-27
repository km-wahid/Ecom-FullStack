import { useState } from "react";
import { LoadStatus, useResource } from "@/components/forms/remote";
export function AreaPicker({
  value,
  onChange,
  initialLabel,
  error,
}: {
  value: string;
  onChange: (value: string, label: string) => void;
  initialLabel?: string;
  error?: string;
}) {
  const [draft, setDraft] = useState(""),
    [query, setQuery] = useState(""),
    [parent, setParent] = useState(""),
    [page, setPage] = useState(1);
  const params = new URLSearchParams({ perPage: "100", page: String(page) });
  if (query) params.set("q", query);
  else if (parent) params.set("parentId", parent);
  const resource = useResource(
    "get_delivery_areas",
    undefined,
    params.toString(),
  );
  const areas = resource.data?.data ?? [];
  return (
    <div className="form-stack">
      <div className="actions">
        <label className="field">
          Search delivery areas
          <input
            value={draft}
            maxLength={120}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => {
            setQuery(draft.trim());
            setParent("");
            setPage(1);
          }}
        >
          Search areas
        </button>
      </div>
      <LoadStatus {...resource} />
      <label className="field" htmlFor="delivery-area">
        Delivery area
        <select
          id="delivery-area"
          name="areaId"
          value={value}
          required
          aria-invalid={!!error}
          aria-describedby={error ? "areaId-error" : undefined}
          onChange={(e) => {
            const area = areas.find((a) => String(a.id) === e.target.value);
            onChange(e.target.value, area ? `${area.name} (${area.kind})` : "");
          }}
        >
          <option value="">Choose an area</option>
          {value && !areas.some((a) => String(a.id) === value) && (
            <option value={value}>{initialLabel || "Selected area"}</option>
          )}
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.kind})
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="field-error" id="areaId-error">
          {error}
        </p>
      )}
      <div className="actions">
        <button
          className="text-button"
          type="button"
          disabled={!value}
          onClick={() => {
            setParent(value);
            setQuery("");
            setPage(1);
          }}
        >
          Browse places within selected area
        </button>
        <button
          className="text-button"
          type="button"
          onClick={() => {
            setParent("");
            setQuery("");
            setDraft("");
            setPage(1);
          }}
        >
          Show all divisions
        </button>
      </div>
      {!resource.loading && !resource.error && !areas.length && (
        <p>
          No further areas found here. Select another area or search by name.
        </p>
      )}
      {resource.data && resource.data.metadata.lastPage > 1 && (
        <div className="actions">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous areas
          </button>
          <span>Page {page}</span>
          <button
            type="button"
            disabled={page >= resource.data.metadata.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Next areas
          </button>
        </div>
      )}
    </div>
  );
}
