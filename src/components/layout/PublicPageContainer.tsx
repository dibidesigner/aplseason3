import type { HTMLAttributes } from "react";

export function PublicPageContainer({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <div className={`page-container ${className}`.trim()} {...props} />;
}
