"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/forms";
import { OTP_CODE_MAX_LENGTH } from "../domain/otp-policy";
import { safeReturnPath } from "../domain/return-path";

type Step = "phone" | "otp";
export function LoginForm({ returnTo }: { returnTo?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const otpHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(
      () => setSeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [seconds]);

  async function requestCode() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone }),
      });
      const body = (await response.json()) as {
        message?: string;
        retryAfterSeconds?: number;
      };
      if (!response.ok) throw new Error(body.message ?? "ارسال کد انجام نشد.");
      setStep("otp");
      setSeconds(body.retryAfterSeconds ?? 60);
      window.setTimeout(() => otpHeading.current?.focus(), 0);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "ارسال کد انجام نشد.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (step === "phone") {
      await requestCode();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone, code }),
      });
      const body = (await response.json()) as { message?: string };
      if (!response.ok)
        throw new Error(
          body.message ?? "کد واردشده معتبر نیست یا منقضی شده است.",
        );
      router.replace(safeReturnPath(returnTo));
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "کد واردشده معتبر نیست یا منقضی شده است.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate aria-busy={busy}>
      {error ? (
        <div className="auth-error" role="alert">
          {error}
        </div>
      ) : null}
      {step === "phone" ? (
        <>
          <Input
            id="phone"
            label="شماره موبایل"
            description="مثال: ۰۹۱۲۳۴۵۶۷۸۹"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            inputMode="tel"
            autoComplete="tel-national"
            dir="ltr"
            required
            disabled={busy}
          />
          <button
            className="ui-button ui-button--primary"
            disabled={busy}
            type="submit"
          >
            {busy ? "در حال ارسال…" : "دریافت کد ورود"}
          </button>
        </>
      ) : (
        <>
          <h2 ref={otpHeading} tabIndex={-1}>
            کد یک‌بارمصرف
          </h2>
          <p>
            کد ارسال‌شده را وارد کنید. پیام پاسخ، وجود یا نبود حساب قبلی را مشخص
            نمی‌کند.
          </p>
          <Input
            id="otp"
            className="auth-otp"
            label="کد تأیید پیامک‌شده"
            value={code}
            onChange={(event) =>
              setCode(
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, OTP_CODE_MAX_LENGTH),
              )
            }
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            dir="ltr"
            required
            disabled={busy}
          />
          <button
            className="ui-button ui-button--primary"
            disabled={busy}
            type="submit"
          >
            {busy ? "در حال بررسی…" : "ورود"}
          </button>
          <div className="auth-actions">
            <button
              className="ui-button ui-button--ghost"
              type="button"
              disabled={busy || seconds > 0}
              onClick={requestCode}
            >
              {seconds > 0
                ? `ارسال دوباره تا ${seconds} ثانیه`
                : "ارسال دوباره کد"}
            </button>
            <button
              className="ui-button ui-button--ghost"
              type="button"
              disabled={busy}
              onClick={() => {
                setStep("phone");
                setCode("");
                setError("");
              }}
            >
              تغییر شماره
            </button>
          </div>
          <p className="ui-visually-hidden" aria-live="polite">
            {seconds === 0 ? "امکان ارسال دوباره کد فراهم است." : ""}
          </p>
        </>
      )}
    </form>
  );
}
