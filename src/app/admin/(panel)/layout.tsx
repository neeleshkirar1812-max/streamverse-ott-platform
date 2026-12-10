import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getSiteConfig } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, site] = await Promise.all([getAdminSession(), getSiteConfig()]);

  if (!session?.user) {
    redirect("/admin/login");
  }

  return (
    <AdminShell siteName={site.siteName} adminEmail={session.user.email || ""}>
      {children}
    </AdminShell>
  );
}
