"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminNavigation } from "@/components/layout/AdminNavigation";
import type { User } from "@/features/user-management/types/user.types";

interface AdminSidebarProps {
  currentUser: User;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onNavigate: () => void;
}

export function AdminSidebar({ currentUser, isCollapsed, isMobileOpen, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin navigation"
      className="admin-sidebar"
      data-collapsed={isCollapsed}
      data-mobile-open={isMobileOpen}
    >
      <div className="admin-sidebar__brand">
        <Link aria-label="APL Season 3 dashboard" className="brand" href="/admin" onClick={onNavigate}>
          <span className="brand-mark">APL</span>
          <span className="brand-copy"><strong>APL Season 3</strong><small>Management</small></span>
        </Link>
      </div>
      <div className="admin-sidebar__scroll">
        <AdminNavigation currentUserRole={currentUser.role} isCollapsed={isCollapsed} onNavigate={onNavigate} pathname={pathname} />
      </div>
      <div className="sidebar-profile">
        <span aria-hidden="true" className="sidebar-profile__avatar">TA</span>
        <span className="sidebar-profile__copy"><strong>{currentUser.fullName}</strong><small>{currentUser.role.replace("_", " ")}</small></span>
      </div>
    </aside>
  );
}
