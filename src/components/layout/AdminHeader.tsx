import { Bell, PanelLeft } from "lucide-react";
import { AdminBreadcrumb } from "@/components/layout/AdminBreadcrumb";
import { AdminMobileNavigation } from "@/components/layout/AdminMobileNavigation";
import { IconButton } from "@/components/ui/Button";
import type { User } from "@/features/user-management/types/user.types";

interface AdminHeaderProps {
  title: string;
  breadcrumbs: Array<{ label: string; href?: string }>;
  onMenuClick: () => void;
  onCollapseClick: () => void;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  currentUser: User;
}

export function AdminHeader({ title, breadcrumbs, onMenuClick, onCollapseClick, isCollapsed, isMobileOpen, currentUser }: AdminHeaderProps) {
  return (
    <header className="admin-header">
      <div className="admin-header__title-row">
        <AdminMobileNavigation isOpen={isMobileOpen} onOpen={onMenuClick} />
        <IconButton className="admin-collapse-button" icon={<PanelLeft size={19} />} label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={onCollapseClick} />
        <div className="admin-header__title">
          <h1>{title}</h1>
          <AdminBreadcrumb items={breadcrumbs} />
        </div>
      </div>
      <div className="admin-header__actions">
        <IconButton icon={<Bell size={18} />} label="Notifications (coming soon)" />
        <div className="admin-user">
          <span aria-hidden="true" className="admin-user__avatar">{currentUser.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
          <span className="admin-user__copy"><strong>{currentUser.fullName}</strong><small>{currentUser.role.replace("_", " ")}</small></span>
        </div>
      </div>
    </header>
  );
}
