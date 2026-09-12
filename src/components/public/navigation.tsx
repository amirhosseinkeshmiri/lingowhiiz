"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { useEffect, useId, useRef, useState } from "react";

import {
  getPrimaryNavigation,
  isRouteActive,
  publicRoutes,
} from "@/config/public-site";

const focusableSelector =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function ActiveLink({
  href,
  label,
  className = "",
  onClick,
}: {
  href: string;
  label: string;
  className?: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active = isRouteActive(pathname, href as `/${string}` | "/");
  return (
    <Link
      href={href}
      className={[className, active ? "is-active" : ""]
        .filter(Boolean)
        .join(" ")}
      aria-current={active ? "page" : undefined}
      {...(onClick ? { onClick } : {})}
    >
      {label}
    </Link>
  );
}

export function Navigation({
  publicBranchesEnabled = false,
  accountNavigation = { href: "/login", label: "ورود" },
}: {
  publicBranchesEnabled?: boolean;
  accountNavigation?: { href: "/login" | "/account"; label: string };
}) {
  const [open, setOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(72);
  const drawerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const toggleMenu = () => {
    if (!open) {
      const header = triggerRef.current?.closest("header");
      if (header)
        setMenuTop(Math.max(0, header.getBoundingClientRect().bottom));
    }
    setOpen((current) => !current);
  };

  useEffect(() => {
    const header = triggerRef.current?.closest("header");
    if (!header) return;

    const syncHeaderSurface = () => {
      header.toggleAttribute("data-scrolled", window.scrollY > 8);
    };

    syncHeaderSurface();
    window.addEventListener("scroll", syncHeaderSurface, { passive: true });

    return () => {
      window.removeEventListener("scroll", syncHeaderSurface);
      header.removeAttribute("data-scrolled");
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    if (!trigger) return;
    const brand = trigger
      .closest("header")
      ?.querySelector<HTMLElement>(".public-brand");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (brand) brand.inert = true;
    document
      .querySelectorAll<HTMLElement>(".announcement, [data-public-background]")
      .forEach((element) => {
        element.inert = true;
      });
    trigger.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = [
        trigger,
        ...drawerRef.current.querySelectorAll<HTMLElement>(focusableSelector),
      ];
      const first = focusable.at(0);
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const syncMenuTop = () => {
      const header = triggerRef.current?.closest("header");
      if (header)
        setMenuTop(Math.max(0, header.getBoundingClientRect().bottom));
    };
    window.addEventListener("resize", syncMenuTop);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", syncMenuTop);
      document.body.style.overflow = previousOverflow;
      if (brand) brand.inert = false;
      document
        .querySelectorAll<HTMLElement>(
          ".announcement, [data-public-background]",
        )
        .forEach((element) => {
          element.inert = false;
        });
      trigger?.focus();
    };
  }, [open]);

  useEffect(() => {
    const closeAfterHistoryNavigation = () => setOpen(false);
    window.addEventListener("popstate", closeAfterHistoryNavigation);
    return () =>
      window.removeEventListener("popstate", closeAfterHistoryNavigation);
  }, []);

  const mobileItems = getPrimaryNavigation(publicBranchesEnabled).filter(
    (item) => item !== publicRoutes.placementTest,
  );
  const authenticated = accountNavigation.href === "/account";

  return (
    <>
      <nav className="desktop-navigation" aria-label="ناوبری اصلی">
        <ul>
          {getPrimaryNavigation(publicBranchesEnabled).map((item) => (
            <li key={item.href}>
              <ActiveLink
                href={item.href}
                label={item.label}
                className={
                  item === publicRoutes.rewardWheel ? "reward-nav-link" : ""
                }
              />
            </li>
          ))}
        </ul>
      </nav>
      <div className="header-actions">
        <Link
          className="header-sign-in"
          href={accountNavigation.href}
          title={accountNavigation.label}
        >
          {accountNavigation.label}
        </Link>
      </div>
      <button
        ref={triggerRef}
        className="mobile-menu-trigger"
        type="button"
        aria-label={open ? "بستن منو" : "باز کردن منو"}
        aria-expanded={open}
        aria-controls={drawerId}
        onClick={toggleMenu}
      >
        <span className="mobile-menu-trigger__icon" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
      <div
        aria-hidden={!open}
        className="mobile-menu-layer"
        data-open={open}
        inert={!open}
        style={{ "--mobile-menu-top": `${menuTop}px` } as CSSProperties}
      >
        <div
          ref={drawerRef}
          className="mobile-menu"
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-label="منوی اصلی"
        >
          <div className="mobile-menu__content">
            <div className="mobile-menu__intro" aria-hidden="true">
              <span>مسیرهای لینگوویز</span>
              <i />
            </div>
            <nav aria-label="ناوبری موبایل">
              <ul>
                {mobileItems.map((item, index) => (
                  <li
                    key={item.href}
                    style={{ "--menu-index": index } as CSSProperties}
                  >
                    <ActiveLink
                      href={item.href}
                      label={item.label}
                      className={
                        item === publicRoutes.rewardWheel
                          ? "reward-nav-link"
                          : ""
                      }
                      onClick={() => setOpen(false)}
                    />
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mobile-menu__actions">
              <ActiveLink
                className="ui-button ui-button--primary ui-button--large mobile-menu__placement"
                href={publicRoutes.placementTest.href}
                label="شروع تعیین سطح"
                onClick={() => setOpen(false)}
              />
              <div className="mobile-menu__account">
                <span>
                  {authenticated ? "حساب کاربری" : "ورود به حساب کاربری"}
                </span>
                {authenticated ? (
                  <small>
                    {accountNavigation.label
                      .replace(/^سلام\s*/, "")
                      .replace(/\s*👋$/, "")}
                  </small>
                ) : (
                  <small>پیگیری نتیجه‌ها و درخواست‌ها</small>
                )}
                <ActiveLink
                  href={accountNavigation.href}
                  label={authenticated ? "مشاهده حساب" : "ورود"}
                  onClick={() => setOpen(false)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
