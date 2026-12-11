import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "flat" | "muted";
}

export function Card({ variant = "default", className = "", ...cardProps }: CardProps) {
  return <div className={`ui-card ${variant === "default" ? "" : `ui-card--${variant}`} ${className}`.trim()} {...cardProps} />;
}

interface StatusBadgeProps {
  label: string;
  status?: "live" | "active" | "neutral";
  showDot?: boolean;
}

export function StatusBadge({ label, status = "neutral", showDot = false }: StatusBadgeProps) {
  return <span className={`ui-status ui-status--${status}`}>{showDot && <span className="ui-status__dot" aria-hidden="true" />}{label}</span>;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, eyebrow, action }: PageHeaderProps) {
  return (
    <header className="ui-page-header">
      <div>
        {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export interface DataTableColumn<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  align?: "left" | "right";
}

interface DataTableProps<Row> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowKey: (row: Row) => string | number;
  label: string;
}

export function DataTable<Row>({ columns, rows, getRowKey, label }: DataTableProps<Row>) {
  return (
    <div className="ui-data-table-wrap">
      <table className="ui-data-table">
        <caption className="sr-only">{label}</caption>
        <thead><tr>{columns.map((column) => <th key={column.header} scope="col" style={{ textAlign: column.align ?? "left" }}>{column.header}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => <td key={column.header} style={{ textAlign: column.align ?? "left" }}>{column.cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="ui-empty-state">
      {icon && <span className="ui-empty-state__icon" aria-hidden="true">{icon}</span>}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="section-stack" style={{ marginTop: "var(--space-4)" }}>{action}</div>}
    </div>
  );
}

interface LoadingSkeletonProps {
  variant?: "title" | "text" | "block";
  className?: string;
}

export function LoadingSkeleton({ variant = "text", className = "" }: LoadingSkeletonProps) {
  return <span aria-hidden="true" className={`ui-skeleton ui-skeleton--${variant} ${className}`.trim()} />;
}

interface LoadingSpinnerProps {
  label?: string;
}

export function LoadingSpinner({ label = "Loading" }: LoadingSpinnerProps) {
  return <span aria-label={label} className="ui-spinner" role="status" />;
}

interface ErrorMessageProps {
  children: ReactNode;
}

export function ErrorMessage({ children }: ErrorMessageProps) {
  return <p className="ui-error-message" role="alert">{children}</p>;
}
