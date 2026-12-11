import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/server/auth/adminSession";

export default async function UserManagementLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentAdminUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "SUPER_ADMIN") redirect("/admin");
  return children;
}
