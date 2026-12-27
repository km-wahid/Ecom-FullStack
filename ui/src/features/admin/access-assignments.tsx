import { useState } from "react";
import { ActionStatus, useAction } from "@/components/forms/remote";
import { ConfirmButton } from "./primitives";

export function AccessAssignments({
  title,
  options,
  selected,
  limit,
  onSave,
}: {
  title: string;
  options: { id: number; name: string; description?: string | null }[];
  selected: number[];
  limit: number;
  onSave: (ids: number[]) => Promise<void>;
}) {
  const [ids, setIds] = useState(selected),
    action = useAction();
  const missing = ids.some((id) => !options.some((o) => o.id === id));
  return (
    <section className="form-stack">
      <fieldset disabled={action.busy} className="form-stack">
        <legend>{title}</legend>
        {options.map((o) => (
          <label key={o.id}>
            <input
              type="checkbox"
              checked={ids.includes(o.id)}
              onChange={(e) =>
                setIds(
                  e.target.checked
                    ? [...ids, o.id]
                    : ids.filter((id) => id !== o.id),
                )
              }
            />{" "}
            {o.name}
            {o.description && <span> — {o.description}</span>}
          </label>
        ))}
        {!options.length && <p>No options available.</p>}
      </fieldset>
      {missing && (
        <p role="alert">
          An assigned entry is unavailable. Refresh this page before changing
          assignments.
        </p>
      )}
      {ids.length > limit && (
        <p role="alert">Choose at most {limit} entries.</p>
      )}
      <ActionStatus action={action} />
      <ConfirmButton
        label={"Save " + title.toLowerCase()}
        disabled={action.busy || missing || ids.length > limit}
        onConfirm={() =>
          action.run(async () => {
            await onSave(ids);
            action.setMessage("Assignments saved.");
          })
        }
      >
        Replace all {title.toLowerCase()} with{" "}
        {ids.length
          ? options
              .filter((o) => ids.includes(o.id))
              .map((o) => o.name)
              .join(", ")
          : "no assignments"}
        ? This can change staff access immediately.
      </ConfirmButton>
    </section>
  );
}
