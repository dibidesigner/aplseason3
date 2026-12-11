import type { ReactNode } from "react";
import Link from "next/link";

export default function AdminAuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="login-page">
      <div className="login-page__content">
        <Link aria-label="Return to APL Season 3 public site" className="brand login-page__brand" href="/">
          <span className="brand-mark">APL</span>
          <span className="brand-copy"><strong>APL Season 3</strong><small>Administration</small></span>
        </Link>
        {children}
        <p className="login-page__credit">Score Managed by Dibi Hembram</p>
      </div>
    </main>
  );
}
