import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

type Spacing = "1" | "2" | "3" | "4" | "5" | "6" | "8" | "10" | "12";

function gapStyle(
  name: "--stack-gap" | "--inline-gap",
  gap: Spacing,
): CSSProperties {
  return { [name]: `var(--space-${gap})` } as CSSProperties;
}

export function Container({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={`ui-container ${className}`.trim()} {...props} />;
}

export function Stack({
  gap = "4",
  className = "",
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { gap?: Spacing }) {
  return (
    <div
      className={`ui-stack ${className}`.trim()}
      style={{ ...gapStyle("--stack-gap", gap), ...style }}
      {...props}
    />
  );
}

export function Inline({
  gap = "3",
  className = "",
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { gap?: Spacing }) {
  return (
    <div
      className={`ui-inline ${className}`.trim()}
      style={{ ...gapStyle("--inline-gap", gap), ...style }}
      {...props}
    />
  );
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="ui-visually-hidden">{children}</span>;
}
