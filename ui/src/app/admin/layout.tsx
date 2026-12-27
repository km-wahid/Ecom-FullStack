import { AdminShell } from "@/features/admin/session";
import { store } from "@/lib/settings";
export const metadata = {
  title: {
    default: "Administration",
    template: "%s | " + store.name + " Admin",
  },
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
