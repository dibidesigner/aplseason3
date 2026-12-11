import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import {
  Activity, BarChart3, CalendarDays, CircleUserRound, ClipboardList, LayoutDashboard,
  LogOut, Settings, Shield, Trophy, Users, UserRound, type LucideProps,
} from "lucide-react";
import type { UserRole } from "@/features/user-management/types/user.types";

export interface AdminNavigationLink {
  label: string;
  href?: string;
  icon: LucideIcon;
  requiredRole?: UserRole;
  action?: "logout";
}

export interface AdminNavigationSection {
  label: string;
  links: AdminNavigationLink[];
}

export const ADMIN_NAVIGATION_SECTIONS: AdminNavigationSection[] = [
  { label: "Dashboard", links: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }] },
  {
    label: "Tournament",
    links: [
      { label: "Tournaments", href: "/admin/tournaments", icon: Trophy },
      { label: "Matches", href: "/admin/matches", icon: CalendarDays },
      { label: "Live Scoring", href: "/admin/live-scoring", icon: Activity },
      { label: "Points Table", href: "/admin/points-table", icon: BarChart3 },
    ],
  },
  {
    label: "Management",
    links: [
      { label: "Teams", href: "/admin/teams", icon: Shield },
      { label: "Players", href: "/admin/players", icon: UserRound },
      { label: "Users", href: "/admin/users", icon: Users, requiredRole: "SUPER_ADMIN" },
    ],
  },
  {
    label: "Reports",
    links: [
      { label: "Player Statistics", href: "/admin/player-statistics", icon: BarChart3 },
      { label: "Match History", href: "/admin/match-history", icon: ClipboardList },
    ],
  },
  {
    label: "Settings",
    links: [
      { label: "Application Settings", href: "/admin/settings", icon: Settings },
      { label: "My Profile", href: "/admin/profile", icon: CircleUserRound },
      { label: "Logout", icon: LogOut, action: "logout" },
    ],
  },
];

export function AdminNavigationIcon({ icon: Icon, ...props }: { icon: LucideIcon } & LucideProps) {
  return <Icon aria-hidden="true" size={18} strokeWidth={1.8} {...props} />;
}

interface AdminNavigationProps {
  pathname: string;
  isCollapsed: boolean;
  currentUserRole: UserRole;
  onNavigate: () => void;
}

export function AdminNavigation({ pathname, isCollapsed, currentUserRole, onNavigate }: AdminNavigationProps) {
  return (
    <nav aria-label="Admin sections">
      {ADMIN_NAVIGATION_SECTIONS.map((section) => (
        <section className="sidebar-section" key={section.label}>
          <h2 className="sidebar-section__label">{section.label}</h2>
          {section.links.filter((link) => !link.requiredRole || link.requiredRole === currentUserRole).map(({ label, href, icon, action }) => {
            if (action === "logout") {
              return (
                <form action="/api/auth/logout" className="sidebar-logout-form" key={label} method="post">
                  <button className="sidebar-link" title={isCollapsed ? label : undefined} type="submit">
                    <span className="sidebar-link__icon"><AdminNavigationIcon icon={icon} /></span>
                    <span className="sidebar-link__label">{label}</span>
                  </button>
                </form>
              );
            }

            const isActive = href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link
                aria-current={isActive ? "page" : undefined}
                className="sidebar-link"
                href={href ?? "/admin"}
                key={href ?? label}
                onClick={onNavigate}
                title={isCollapsed ? label : undefined}
              >
                <span className="sidebar-link__icon"><AdminNavigationIcon icon={icon} /></span>
                <span className="sidebar-link__label">{label}</span>
              </Link>
            );
          })}
        </section>
      ))}
    </nav>
  );
}
