import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface AdminBreadcrumbProps {
  items: Array<{ label: string; href?: string }>;
}

export function AdminBreadcrumb({ items }: AdminBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`}>
          {index > 0 && <ChevronRight aria-hidden="true" className="breadcrumb__separator" size={13} />}
          {item.href && index < items.length - 1 ? <Link href={item.href}>{item.label}</Link> : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
