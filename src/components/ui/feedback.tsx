import type { HTMLAttributes, ReactNode } from "react";

import { VisuallyHidden } from "./layout";

export type Status = "information" | "success" | "warning" | "error";

export function Alert({
  status = "information",
  title,
  children,
}: {
  status?: Status;
  title: string;
  children?: ReactNode;
}) {
  const role = status === "error" ? "alert" : "status";
  return (
    <div className={`ui-alert ui-alert--${status}`} role={role}>
      <span aria-hidden="true">●</span>
      <div>
        <p className="ui-alert__title">{title}</p>
        {children ? <div className="ui-alert__body">{children}</div> : null}
      </div>
    </div>
  );
}

export function Badge({
  status,
  children,
}: {
  status?: Status;
  children: ReactNode;
}) {
  return (
    <span className={`ui-badge${status ? ` ui-badge--${status}` : ""}`}>
      {children}
    </span>
  );
}

export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) {
  return <section className={`ui-card ${className}`.trim()} {...props} />;
}

export function Divider() {
  return <hr className="ui-divider" />;
}

export function Spinner({ label = "در حال بارگذاری" }: { label?: string }) {
  return (
    <span role="status">
      <span className="ui-spinner" aria-hidden="true" />
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}

export function Skeleton({
  label = "محتوا در حال بارگذاری است",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`ui-skeleton ${className}`.trim()}
      role="status"
      aria-label={label}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="ui-state">
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </section>
  );
}

export function ErrorState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="ui-state" role="alert">
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </section>
  );
}
