import Link from "next/link";
import { CalendarDays, Home, Shield, TableProperties, Trophy, Users } from "lucide-react";

const PUBLIC_LINKS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Matches", href: "/matches", icon: CalendarDays },
  { label: "Tournaments", href: "/tournaments", icon: Trophy },
  { label: "Teams", href: "/teams", icon: Shield },
  { label: "Players", href: "/players", icon: Users },
  { label: "Points Table", href: "/points-table", icon: TableProperties },
] as const;

export function PublicNavigation() {
  return (
    <nav aria-label="Main navigation" className="public-navigation">
      {PUBLIC_LINKS.map(({ label, href }) => <Link className="public-navigation__link" href={href} key={href}>{label}</Link>)}
    </nav>
  );
}

export function MobileNavigation() {
  return (
    <nav aria-label="Mobile navigation" className="mobile-navigation">
      {PUBLIC_LINKS.map(({ label, href, icon: Icon }) => (
        <Link className="mobile-navigation__link" href={href} key={href}>
          <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
          <span>{label === "Points Table" ? "Table" : label}</span>
        </Link>
      ))}
    </nav>
  );
}
