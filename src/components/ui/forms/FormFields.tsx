import type { InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FormLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  hint?: string;
  error?: string;
  errorId?: string;
}

export function FormLabel({ children, required = false, hint, error, errorId, ...labelProps }: FormLabelProps) {
  return (
    <span className="ui-field">
      <label className="ui-label" {...labelProps}>
        {children}{required && <span className="ui-label__required" aria-hidden="true">*</span>}
      </label>
      {hint && <span className="ui-hint">{hint}</span>}
      {error && <span className="ui-field-error" id={errorId} role="alert">{error}</span>}
    </span>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`ui-input ${props.className ?? ""}`.trim()} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`ui-textarea ${props.className ?? ""}`.trim()} />;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode;
}

export function Select({ children, ...selectProps }: SelectProps) {
  return <select {...selectProps} className={`ui-select ${selectProps.className ?? ""}`.trim()}>{children}</select>;
}

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
}

export function Checkbox({ label, className = "", ...inputProps }: CheckboxProps) {
  return (
    <label className={`ui-checkbox ${className}`.trim()}>
      <input {...inputProps} type="checkbox" />
      <span>{label}</span>
    </label>
  );
}
