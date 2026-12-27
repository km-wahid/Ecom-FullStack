import { CustomerSecurity, useCustomerOptions } from "./customer-security";
import { Icon } from "@/components/ui/icon";
import styles from "./account.module.css";
import Link from "@/components/ui/link";
import { canonicalPhone } from "@/features/checkout/checkout.validation";
import { api } from "@/lib/api/client";
import { useShopping } from "@/features/cart/shopping-provider";
import {
  AccountGate,
  ActionStatus,
  Field,
  text,
  useAction,
} from "@/components/forms/remote";
const shortcuts = [
  { href: "/account/orders", label: "Orders", icon: "bag" },
  { href: "/track-order", label: "Track order", icon: "box" },
  { href: "/account/addresses", label: "Addresses", icon: "home" },
  { href: "/account/reviews", label: "My reviews", icon: "sparkle" },
  { href: "/account/support", label: "Support tickets", icon: "support" },
] as const;

export function AccountPage() {
  const { user, refresh } = useShopping(),
    action = useAction();
  const options = useCustomerOptions();
  const mobileManaged = options?.mobileEnabled || !!user?.phoneVerifiedAt;
  return (
    <AccountGate>
      {user && (
        <div className={styles.dashboard}>
          <nav className={styles.shortcuts} aria-label="Account navigation">
            {shortcuts.map(({ href, label, icon }) => (
              <Link href={href} key={href}>
                <span className={styles.shortcutIcon}>
                  <Icon name={icon} size={18} />
                </span>
                <span>{label}</span>
                <Icon name="chevron" size={16} />
              </Link>
            ))}
          </nav>
          <div className={styles.settings}>
            <form
              key={user.updatedAt}
              className={`form-stack panel ${styles.card}`}
              aria-labelledby="personal-details"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void action.run(async () => {
                  await api("patch_account_profile", {
                    body: {
                      fullName: text(f, "fullName"),
                      ...(!mobileManaged
                        ? { phone: canonicalPhone(text(f, "phone")) || null }
                        : {}),
                    },
                  });
                  await refresh({ force: true });
                  action.setMessage("Profile saved.");
                });
              }}
            >
              <h2 id="personal-details">Personal details</h2>
              <Field
                name="fullName"
                label="Full name"
                required
                autoComplete="name"
                defaultValue={user.fullName ?? ""}
                maxLength={120}
                error={action.fields.fullName}
              />
              {mobileManaged ? (
                <p className={styles.contactValue}>
                  <strong>Mobile:</strong> {user.phone || "Not set"}{" "}
                  <span
                    className={styles.status}
                    data-verified={!!user.phoneVerifiedAt}
                  >
                    {user.phoneVerifiedAt ? "Verified" : "Unverified"}
                  </span>
                </p>
              ) : (
                <Field
                  name="phone"
                  label="Phone"
                  type="tel"
                  autoComplete="tel"
                  defaultValue={user.phone ?? ""}
                  maxLength={20}
                  error={action.fields.phone}
                />
              )}
              <div className={styles.contactValue}>
                <strong>Email</strong>
                <span>{user.email || "No email added"}</span>
              </div>
              <ActionStatus action={action} />
              <button className="button" disabled={action.busy}>
                Save profile
              </button>
            </form>
            <CustomerSecurity options={options} />
          </div>
        </div>
      )}
    </AccountGate>
  );
}
