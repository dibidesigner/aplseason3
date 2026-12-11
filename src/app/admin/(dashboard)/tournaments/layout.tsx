import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/server/auth/adminSession";

export default async function TournamentManagementLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentAdminUser();
  if (!user) redirect("/admin/login");
  return children;
}
