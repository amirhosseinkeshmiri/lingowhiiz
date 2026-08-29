"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import beeImage from "../../../images/bee.png";
import pressedBeeImage from "../../../images/bee_pressed.png";

import styles from "./bee-cursor.module.css";

const FOCUS_ROUTE_PATTERN =
  /^\/(?:login|account)(?:\/|$)|^\/placement-test\/(?:attempts|results|start)(?:\/|$)/;

export function shouldShowBeeCursor(pathname: string) {
  return !FOCUS_ROUTE_PATTERN.test(pathname);
}

export function BeeCursor() {
  const pathname = usePathname();
  const cursorRef = useRef<HTMLDivElement>(null);
  const shouldShow = shouldShowBeeCursor(pathname);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor || !shouldShow) return;

    const capability = window.matchMedia("(pointer: fine) and (hover: hover)");
    let animationFrame: number | undefined;
    let active = false;
    let x = 0;
    let y = 0;

    const resetPressedState = () => {
      cursor.removeAttribute("data-pressed");
    };
    const hide = () => {
      cursor.removeAttribute("data-visible");
      resetPressedState();
    };
    const paint = () => {
      animationFrame = undefined;
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const handlePointerMove = (event: PointerEvent) => {
      if (!active || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      cursor.dataset.visible = "true";
      if (animationFrame === undefined)
        animationFrame = window.requestAnimationFrame(paint);
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (active && event.button === 0) cursor.dataset.pressed = "true";
    };
    const syncCapability = () => {
      active = capability.matches;
      document.documentElement.classList.toggle("bee-cursor-active", active);
      if (!active) hide();
    };
    const handleVisibility = () => {
      if (document.hidden) hide();
    };

    syncCapability();
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    window.addEventListener("pointerup", resetPressedState, { passive: true });
    window.addEventListener("pointercancel", resetPressedState, {
      passive: true,
    });
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", handleVisibility);
    document.documentElement.addEventListener("mouseleave", hide);
    capability.addEventListener("change", syncCapability);

    return () => {
      if (animationFrame !== undefined)
        window.cancelAnimationFrame(animationFrame);
      resetPressedState();
      document.documentElement.classList.remove("bee-cursor-active");
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", resetPressedState);
      window.removeEventListener("pointercancel", resetPressedState);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.documentElement.removeEventListener("mouseleave", hide);
      capability.removeEventListener("change", syncCapability);
    };
  }, [shouldShow]);

  if (!shouldShow) return null;

  return (
    <div
      ref={cursorRef}
      className={styles.cursor}
      aria-hidden="true"
      data-testid="bee-cursor"
    >
      <Image
        className={`${styles.image} ${styles.defaultImage}`}
        src={beeImage}
        alt=""
        sizes="28px"
        draggable={false}
      />
      <Image
        className={`${styles.image} ${styles.pressedImage}`}
        src={pressedBeeImage}
        alt=""
        sizes="28px"
        draggable={false}
      />
    </div>
  );
}
