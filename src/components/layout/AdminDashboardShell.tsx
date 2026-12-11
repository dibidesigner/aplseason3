"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminPageContainer } from "@/components/layout/AdminPageContainer";
import type { User } from "@/features/user-management/types/user.types";

interface AdminDashboardShellProps {
  children: ReactNode;
  title?: string;
  currentUser: User;
}

const ADMIN_SECTION_LABELS: Record<string, string> = {
  tournaments: "Tournament Management",
  "player-statistics": "Player Statistics",
  "match-history": "Match History",
  "live-scoring": "Live Scoring",
  "points-table": "Points Table",
};

function getAdminPageTitle(pathname: string, suppliedTitle?: string): string {
  if (suppliedTitle) return suppliedTitle;
  if (pathname === "/admin") return "Dashboard";
  if (pathname.startsWith("/admin/tournaments/")) return pathname.endsWith("/edit") ? "Edit Tournament" : pathname.endsWith("/create") ? "Create Tournament" : "Tournament Details";
  if (pathname === "/admin/players") return "Player Management";
  if (pathname.startsWith("/admin/players/")) return pathname.endsWith("/teams") ? "Player Team Memberships" : pathname.endsWith("/edit") ? "Edit Player" : pathname.endsWith("/create") ? "Create Player" : "Player Profile";
  if (pathname === "/admin/teams") return "Team Management";
  if (pathname.startsWith("/admin/teams/")) return pathname.endsWith("/squad") ? "Team Squad" : pathname.endsWith("/edit") ? "Edit Team" : pathname.endsWith("/create") ? "Create Team" : "Team Details";

  const sectionSlug = pathname.split("/").filter(Boolean).at(-1) ?? "Dashboard";
  return ADMIN_SECTION_LABELS[sectionSlug] ?? sectionSlug.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function AdminDashboardShell({ children, title, currentUser }: AdminDashboardShellProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pageTitle = getAdminPageTitle(pathname, title);
  const breadcrumbs = pathname === "/admin"
    ? [{ label: "Dashboard" }]
    : [{ label: "Dashboard", href: "/admin" }, { label: pageTitle }];

  return (
    <div className="admin-shell">
      <AdminSidebar currentUser={currentUser} isCollapsed={isCollapsed} isMobileOpen={isMobileOpen} onNavigate={() => setIsMobileOpen(false)} />
      <button aria-label="Close navigation" className="admin-mobile-overlay" data-visible={isMobileOpen} onClick={() => setIsMobileOpen(false)} type="button" />
      <div className="admin-workspace" data-collapsed={isCollapsed}>
        <AdminHeader
          breadcrumbs={breadcrumbs}
          currentUser={currentUser}
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          onCollapseClick={() => setIsCollapsed((collapsed) => !collapsed)}
          onMenuClick={() => setIsMobileOpen(true)}
          title={pageTitle}
        />
        <AdminPageContainer>{children}</AdminPageContainer>
        <footer className="admin-app-footer">Score Managed by Dibi Hembram</footer>
      </div>
    </div>
  );
}
