import { useCustomerOptions } from "./customer-security";
import { useState } from "react";
import type { Address } from "@/lib/api/contracts";
import { api } from "@/lib/api/client";
import {
  AccountGate,
  ActionStatus,
  Field,
  LoadStatus,
  text,
  useAction,
  useResource,
} from "@/components/forms/remote";
import { AreaPicker } from "@/features/delivery/area-picker";
import { canonicalPhone } from "@/features/checkout/checkout.validation";
export function Addresses() {
  return (
    <AccountGate>
      <AddressContents />
    </AccountGate>
  );
}
function AddressContents() {
  const resource = useResource("get_account_addresses"),
    action = useAction(),
    [editing, setEditing] = useState<Address | null>(null);
  return (
    <div className="form-stack">
      <LoadStatus {...resource} />
      <ActionStatus action={action} />
      {resource.data?.data.addresses.map((address) => (
        <article className="panel" key={address.id}>
          <h2>
            {address.label}
            {address.isDefault ? " · Default" : ""}
          </h2>
          <p>
            {address.recipientName} · {address.phone}
          </p>
          <p>
            {address.addressLine}, {address.area.name}
            {address.landmark ? ` · ${address.landmark}` : ""}
          </p>
          <div className="actions">
            <button className="text-button" onClick={() => setEditing(address)}>
              Edit {address.label}
            </button>
            <button
              className="text-button"
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await api("delete_account_addresses_id", {
                    params: { id: address.id },
                  });
                  await resource.reload();
                  if (editing?.id === address.id) setEditing(null);
                })
              }
            >
              Delete {address.label}
            </button>
            {!address.isDefault && (
              <button
                className="text-button"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await api("patch_account_addresses_id", {
                      params: { id: address.id },
                      body: { isDefault: true },
                    });
                    await resource.reload();
                  })
                }
              >
                Make default
              </button>
            )}
          </div>
        </article>
      ))}
      {resource.data && !resource.data.data.addresses.length && (
        <p>No saved addresses yet.</p>
      )}
      <AddressForm
        key={editing?.id ?? "new"}
        address={editing}
        onSaved={async () => {
          setEditing(null);
          await resource.reload();
        }}
        onCancel={() => setEditing(null)}
      />
    </div>
  );
}
function AddressForm({
  address,
  onSaved,
  onCancel,
}: {
  address: Address | null;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const options = useCustomerOptions();
  const [area, setArea] = useState(address ? String(address.areaId) : ""),
    action = useAction();
  return (
    <form
      className="panel form-stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        void action.run(async () => {
          const body = {
            label: text(f, "label"),
            recipientName: text(f, "recipientName"),
            phone: canonicalPhone(text(f, "phone")),
            areaId: Number(area),
            addressLine: text(f, "addressLine"),
            ...(options?.mobileEnabled
              ? { landmark: text(f, "landmark") || null }
              : {}),
            postalCode: text(f, "postalCode") || null,
            isDefault: f.has("isDefault"),
          };
          if (address)
            await api("patch_account_addresses_id", {
              params: { id: address.id },
              body,
            });
          else await api("post_account_addresses", { body });
          await onSaved();
          form.reset();
          action.setMessage("Address saved.");
        });
      }}
    >
      <h2>{address ? "Edit address" : "Add an address"}</h2>
      <Field
        name="label"
        label="Address label"
        defaultValue={address?.label}
        required
        maxLength={60}
        error={action.fields.label}
      />
      <Field
        name="recipientName"
        label="Recipient name"
        defaultValue={address?.recipientName}
        required
        maxLength={120}
        autoComplete="name"
        error={action.fields.recipientName}
      />
      <Field
        name="phone"
        label="Mobile number"
        type="tel"
        defaultValue={address?.phone}
        required
        autoComplete="tel"
        error={action.fields.phone}
      />
      <AreaPicker
        value={area}
        initialLabel={address?.area.name}
        onChange={setArea}
        error={action.fields.areaId}
      />
      <Field
        name="addressLine"
        label="House, road and area"
        required
        minLength={5}
        maxLength={1000}
        defaultValue={address?.addressLine}
        error={action.fields.addressLine}
      />
      {options?.mobileEnabled && (
        <Field
          name="landmark"
          label="Landmark (optional)"
          maxLength={250}
          defaultValue={address?.landmark ?? ""}
        />
      )}
      <Field
        name="postalCode"
        label="Postal code (optional)"
        maxLength={20}
        defaultValue={address?.postalCode ?? ""}
        error={action.fields.postalCode}
      />
      <label>
        <input
          type="checkbox"
          name="isDefault"
          defaultChecked={address?.isDefault}
        />{" "}
        Default address
      </label>
      <ActionStatus action={action} />
      <button className="button" disabled={action.busy || !area}>
        Save address
      </button>
      {address && (
        <button type="button" className="text-button" onClick={onCancel}>
          Cancel editing
        </button>
      )}
    </form>
  );
}
