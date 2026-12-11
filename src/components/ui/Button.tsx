import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "small" | "medium" | "large";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "medium",
  className = "",
  type = "button",
  ...buttonProps
}: ButtonProps) {
  return <button className={`ui-button ui-button--${variant} ui-button--${size} ${className}`.trim()} type={type} {...buttonProps} />;
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: ReactNode;
}

export function IconButton({ label, icon, className = "", type = "button", ...buttonProps }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={`ui-icon-button ${className}`.trim()}
      title={label}
      type={type}
      {...buttonProps}
    >
      {icon}
    </button>
  );
}

interface ActionButtonProps extends ButtonProps {
  icon?: ReactNode;
  label: string;
}

export function ActionButton({ label, icon, children, ...buttonProps }: ActionButtonProps) {
  return (
    <Button {...buttonProps}>
      {icon}
      {children ?? label}
    </Button>
  );
}
