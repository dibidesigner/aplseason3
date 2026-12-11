import type { HTMLAttributes } from "react";

export function AdminPageContainer({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <div className={`admin-content ${className}`.trim()} {...props} />;
}
