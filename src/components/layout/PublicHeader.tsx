import Link from "next/link";
import { PublicNavigation } from "@/components/layout/PublicNavigation";
import { PublicPageContainer } from "@/components/layout/PublicPageContainer";

export function PublicHeader() {
  return (
    <header className="public-header">
      <PublicPageContainer className="public-header__inner">
        <Link aria-label="APL Season 3 home" className="brand" href="/">
          <span className="brand-mark">APL</span>
          <span className="brand-copy"><strong>APL Season 3</strong><small>Cricket Score Management</small></span>
        </Link>
        <PublicNavigation />
        <div className="public-header__actions"><Link className="ui-button ui-button--outline ui-button--small" href="/admin/login">Admin sign in</Link></div>
      </PublicPageContainer>
    </header>
  );
}
