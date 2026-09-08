"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

export function CopyMediaUrlButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="ui-button ui-button--outline ui-button--small"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(
            new URL(value, location.origin).href,
          );
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2_000);
        } catch {
          setCopied(false);
        }
      }}
      type="button"
    >
      {copied ? "لینک کپی شد" : "کپی لینک"}
    </button>
  );
}

export function MediaDetailDialog({
  label,
  closeHref,
  children,
}: {
  label: string;
  closeHref: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    panel.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.push(closeHref);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeHref, router]);
  return (
    <aside
      aria-label={label}
      aria-modal="true"
      className="media-detail-layer"
      role="dialog"
    >
      <Link
        aria-label="بستن جزئیات رسانه"
        className="media-detail-backdrop"
        href={closeHref}
      />
      <div className="media-detail-panel" ref={panel} tabIndex={-1}>
        {children}
      </div>
    </aside>
  );
}
