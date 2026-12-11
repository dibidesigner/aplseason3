import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminDashboardShell } from "@/components/layout/AdminDashboardShell";
import { getCurrentAdminUser } from "@/server/auth/adminSession";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div aria-busy="true" className="admin-shell-loading" role="status">Loading APL Season 3 admin workspace…</div>}>
      <ProtectedAdminDashboard>{children}</ProtectedAdminDashboard>
    </Suspense>
  );
}

async function ProtectedAdminDashboard({ children }: { children: ReactNode }) {
  const currentUser = await getCurrentAdminUser();
  if (!currentUser) redirect("/admin/login");
  return <AdminDashboardShell currentUser={currentUser}>{children}</AdminDashboardShell>;
}
