"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import beeImage from "../../../images/bee.png";

import styles from "./flying-bee.module.css";

const FOCUS_ROUTE_PATTERN =
  /^\/(?:login|account)(?:\/|$)|^\/placement-test\/(?:attempts|results|start)(?:\/|$)/;

type Point = Readonly<{ x: number; y: number }>;

export function shouldShowFlyingBee(pathname: string) {
  return !FOCUS_ROUTE_PATTERN.test(pathname);
}

function randomBetween(minimum: number, maximum: number) {
  return minimum + Math.random() * Math.max(0, maximum - minimum);
}

function transformFor(point: Point, rotation: number) {
  return `translate3d(${point.x}px, ${point.y}px, 0) rotate(${rotation}deg)`;
}

export function FlyingBee() {
  const pathname = usePathname();
  const beeRef = useRef<HTMLDivElement>(null);
  const shouldShow = shouldShowFlyingBee(pathname);

  useEffect(() => {
    const bee = beeRef.current;
    if (!bee || !shouldShow) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let activeAnimation: Animation | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let current: Point = { x: 0, y: 0 };

    const bounds = () => {
      const mobile = window.innerWidth < 600;
      const edgePadding = mobile ? 12 : 24;
      const beeBounds = bee.getBoundingClientRect();

      return {
        mobile,
        minimumX: edgePadding,
        maximumX: Math.max(
          edgePadding,
          window.innerWidth - beeBounds.width - edgePadding,
        ),
        minimumY: edgePadding,
        maximumY: Math.max(
          edgePadding,
          window.innerHeight - beeBounds.height - edgePadding,
        ),
      };
    };

    const destinationFor = (
      mobile: boolean,
      limits: ReturnType<typeof bounds>,
    ) => {
      const { minimumX, maximumX, minimumY, maximumY } = limits;

      if (mobile) {
        const horizontalSpan = maximumX - minimumX;
        const useLeftEdge = Math.random() < 0.5;
        return {
          x: useLeftEdge
            ? randomBetween(minimumX, minimumX + horizontalSpan * 0.28)
            : randomBetween(maximumX - horizontalSpan * 0.28, maximumX),
          y: randomBetween(minimumY, maximumY),
        };
      }

      return {
        x: randomBetween(minimumX, maximumX),
        y: randomBetween(minimumY, maximumY),
      };
    };

    const flyToNextWaypoint = () => {
      if (stopped) return;

      const limits = bounds();
      let destination = destinationFor(limits.mobile, limits);
      const minimumTravel = Math.min(
        150,
        (limits.maximumX - limits.minimumX) * 0.3,
      );

      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (
          Math.hypot(destination.x - current.x, destination.y - current.y) >=
          minimumTravel
        )
          break;
        destination = destinationFor(limits.mobile, limits);
      }

      const deltaX = destination.x - current.x;
      const deltaY = destination.y - current.y;
      if (Math.abs(deltaX) > 18) {
        bee.style.setProperty("--bee-direction", deltaX > 0 ? "1" : "-1");
      }

      const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);
      const rotation = Math.max(-16, Math.min(16, angle * 0.16));
      const midpoint = {
        x: current.x + deltaX * 0.5,
        y: Math.max(
          limits.minimumY,
          Math.min(
            limits.maximumY,
            current.y +
              deltaY * 0.5 +
              randomBetween(limits.mobile ? -12 : -24, limits.mobile ? 12 : 24),
          ),
        ),
      };
      const distance = Math.hypot(deltaX, deltaY);
      const duration =
        (limits.mobile ? 6_800 : 4_800) +
        Math.min(
          distance * (limits.mobile ? 7 : 5),
          limits.mobile ? 4_200 : 3_800,
        ) +
        randomBetween(0, 1_100);
      const finalTransform = transformFor(destination, rotation * 0.45);

      activeAnimation = bee.animate(
        [
          { transform: transformFor(current, 0), offset: 0 },
          { transform: transformFor(midpoint, rotation), offset: 0.52 },
          { transform: finalTransform, offset: 1 },
        ],
        {
          duration,
          easing: "cubic-bezier(0.45, 0.05, 0.2, 1)",
          fill: "forwards",
        },
      );

      activeAnimation.onfinish = () => {
        current = destination;
        bee.style.transform = finalTransform;
        activeAnimation?.cancel();
        flyToNextWaypoint();
      };
    };

    const placeAndStart = () => {
      activeAnimation?.cancel();
      const limits = bounds();
      current = {
        x: Math.random() < 0.5 ? limits.minimumX : limits.maximumX,
        y: randomBetween(limits.minimumY, limits.maximumY),
      };
      bee.style.transform = transformFor(current, 0);
      bee.dataset.ready = "true";
      flyToNextWaypoint();
    };

    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!document.hidden && !reducedMotion.matches) placeAndStart();
      }, 160);
    };
    const handleMotionPreference = () => {
      if (reducedMotion.matches) {
        activeAnimation?.cancel();
        bee.removeAttribute("data-ready");
      } else if (!document.hidden) {
        placeAndStart();
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        activeAnimation?.pause();
      } else if (!reducedMotion.matches) {
        placeAndStart();
      }
    };

    if (!reducedMotion.matches && !document.hidden) placeAndStart();
    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    reducedMotion.addEventListener("change", handleMotionPreference);

    return () => {
      stopped = true;
      activeAnimation?.cancel();
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotion.removeEventListener("change", handleMotionPreference);
    };
  }, [shouldShow]);

  if (!shouldShow) return null;

  return (
    <div
      ref={beeRef}
      className={styles.bee}
      aria-hidden="true"
      data-testid="flying-bee"
    >
      <Image
        className={styles.image}
        src={beeImage}
        alt=""
        sizes="(max-width: 600px) 40px, 56px"
        draggable={false}
      />
    </div>
  );
}
