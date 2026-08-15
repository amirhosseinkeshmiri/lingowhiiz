"use client";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { officialBrand } from "@/config/brand";
import type { AdminNavigationItem } from "../application/navigation";
import { AdminNavigation } from "./admin-navigation";
const focusable =
  'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function AdminMobileDrawer({
  items,
}: {
  items: readonly AdminNavigationItem[];
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const triggerElement = trigger.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawer.current) return;
      const elements = [
        ...drawer.current.querySelectorAll<HTMLElement>(focusable),
      ];
      const first = elements.at(0);
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = previous;
      triggerElement?.focus();
    };
  }, [open]);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="admin-menu-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(true)}
      >
        ☰ <span>فهرست مدیریت</span>
      </button>
      {open ? (
        <div className="admin-drawer-layer">
          <button
            className="admin-drawer-backdrop"
            aria-label="بستن فهرست"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div
            ref={drawer}
            id={id}
            className="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="فهرست مدیریت"
          >
            <div className="admin-drawer-heading">
              <span className="admin-drawer-brand">
                <Image
                  src={officialBrand.logoPath}
                  width={500}
                  height={500}
                  sizes="64px"
                  alt=""
                />
                <strong>مدیریت لینگوویز</strong>
              </span>
              <button
                ref={close}
                type="button"
                aria-label="بستن فهرست"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <AdminNavigation items={items} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}
