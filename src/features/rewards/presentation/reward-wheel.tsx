"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  rewardWheelLabelLayout,
  rewardWheelSlicePath,
} from "./wheel-label-layout";

type Segment = { label: string; icon: string | null; order: number };
type Result = {
  segmentOrder: number;
  segmentLabel: string;
  prizeTitle: string;
  prizeDescription: string | null;
  winning: boolean;
  fulfillmentStatus: string;
  spunAt: string;
};

export function RewardWheelExperience({
  segments,
  ctaLabel,
  authenticated,
  eligible,
  reason,
  initialResult,
  helpText,
}: {
  segments: readonly Segment[];
  ctaLabel: string;
  authenticated: boolean;
  eligible: boolean;
  reason: string | null;
  initialResult: Result | null;
  helpText: string | null;
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState(initialResult);
  const [pendingResult, setPendingResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const revealTimer = useRef<number | undefined>(undefined);
  const segmentAngle = 360 / Math.max(segments.length, 1);

  useEffect(
    () => () => {
      if (revealTimer.current !== undefined)
        window.clearTimeout(revealTimer.current);
    },
    [],
  );

  async function spin() {
    if (spinning || !eligible) return;
    setSpinning(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/rewards/spin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      const body = (await response.json()) as {
        message?: string;
        result?: Result;
      };
      if (!response.ok || !body.result)
        throw new Error(body.message ?? "چرخاندن گردونه انجام نشد.");
      const targetIndex = Math.max(
        0,
        segments.findIndex(
          (segment) => segment.order === body.result!.segmentOrder,
        ),
      );
      const target = 360 - (targetIndex + 0.5) * segmentAngle;
      setPendingResult(body.result);
      setRotation((current) => current + 5 * 360 + target - (current % 360));
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      revealTimer.current = window.setTimeout(
        () => {
          setResult(body.result ?? null);
          setPendingResult(null);
          setSpinning(false);
        },
        reduced ? 80 : 4_200,
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "چرخاندن گردونه انجام نشد.",
      );
      setSpinning(false);
    }
  }

  const statusMessage = spinning
    ? pendingResult
      ? "نتیجه ثبت شد؛ گردونه در حال نمایش جایزه است."
      : "در حال ثبت امن نتیجه گردونه…"
    : result
      ? result.winning
        ? `شما برنده ${result.prizeTitle} شدید.`
        : "نتیجه این نوبت بدون جایزه بود."
      : "";

  return (
    <div className="reward-wheel-experience">
      <div className="reward-stage">
        <span
          className="reward-decoration reward-decoration--gift"
          aria-hidden="true"
        >
          🎁
        </span>
        <span
          className="reward-decoration reward-decoration--ticket"
          aria-hidden="true"
        >
          ٪
        </span>
        <span
          className="reward-decoration reward-decoration--star"
          aria-hidden="true"
        >
          ✦
        </span>
        <div className="reward-pointer" aria-hidden="true" />
        <div
          className="reward-wheel"
          data-spinning={spinning || undefined}
          style={
            {
              "--reward-segments": segments.length,
              "--reward-rotation": `${rotation}deg`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        >
          <div className="reward-wheel__disc">
            <svg
              className="reward-wheel__segments"
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              {segments.map((segment, index) => (
                <path
                  className="reward-wheel__slice"
                  data-tone={["warm", "cream", "soft"][index % 3]}
                  d={rewardWheelSlicePath(index, segments.length)}
                  key={segment.order}
                />
              ))}
            </svg>
            {segments.map((segment, index) => {
              const layout = rewardWheelLabelLayout(index, segments.length);
              return (
                <span
                  className="reward-wheel__label"
                  data-segment-end={layout.endAngle}
                  data-segment-midpoint={layout.midpointAngle}
                  data-segment-start={layout.startAngle}
                  key={segment.order}
                  style={
                    {
                      "--reward-label-x": `${layout.xPercent}%`,
                      "--reward-label-y": `${layout.yPercent}%`,
                      "--reward-label-rotation": `${layout.rotation}deg`,
                      "--reward-label-width": `${layout.maxWidthPercent}%`,
                      "--reward-label-height": `${layout.maxHeightPercent}%`,
                      "--reward-label-font-scale": layout.fontScale,
                      "--reward-label-lines": layout.maxLines,
                    } as React.CSSProperties
                  }
                >
                  {segment.icon ? (
                    <span className="reward-wheel__label-icon">
                      {segment.icon}
                    </span>
                  ) : null}
                  <span className="reward-wheel__label-text">
                    {segment.label}
                  </span>
                </span>
              );
            })}
            <span className="reward-wheel__hub">LW</span>
          </div>
        </div>
      </div>

      <ul className="ui-visually-hidden" aria-label="جوایز گردونه">
        {segments.map((segment) => (
          <li key={segment.order}>{segment.label}</li>
        ))}
      </ul>

      <div className="reward-controls">
        {!authenticated ? (
          <Link
            className="ui-button ui-button--primary reward-spin-button"
            href="/login?returnTo=%2Fwheel"
          >
            برای چرخاندن وارد شوید
          </Link>
        ) : (
          <button
            className="ui-button ui-button--primary reward-spin-button"
            type="button"
            disabled={!eligible || spinning || Boolean(result)}
            onClick={spin}
          >
            {spinning ? "در حال چرخش…" : ctaLabel}
          </button>
        )}
        {!result && reason && reason !== "LOGIN_REQUIRED" ? (
          <p className="reward-eligibility">{eligibilityMessage(reason)}</p>
        ) : null}
        {error ? (
          <p className="reward-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="ui-visually-hidden" aria-live="polite">
          {statusMessage}
        </p>
      </div>

      {result ? (
        <section
          className={`reward-result ${result.winning ? "is-winning" : "is-neutral"}`}
          aria-labelledby="reward-result-title"
        >
          <p className="reward-result__eyebrow">نتیجه گردونه شما</p>
          <h2 id="reward-result-title">
            {result.winning ? "تبریک! شما برنده شدید" : "این بار بدون جایزه"}
          </h2>
          <strong>{result.prizeTitle}</strong>
          {result.prizeDescription ? <p>{result.prizeDescription}</p> : null}
          <small>
            {new Intl.DateTimeFormat("fa-IR", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(result.spunAt))}
          </small>
          {helpText ? <p>{helpText}</p> : null}
        </section>
      ) : null}
    </div>
  );
}

function eligibilityMessage(reason: string) {
  const messages: Record<string, string> = {
    ALREADY_SPUN: "شما قبلاً در این گردونه شرکت کرده‌اید.",
    UPCOMING: "زمان این گردونه هنوز شروع نشده است.",
    ENDED: "زمان شرکت در این گردونه به پایان رسیده است.",
    INACTIVE: "این گردونه اکنون غیرفعال است.",
    NO_REWARDS: "در حال حاضر جایزه واجد شرایطی باقی نمانده است.",
  };
  return messages[reason] ?? "امکان چرخاندن گردونه در حال حاضر وجود ندارد.";
}
