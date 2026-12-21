"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/forms";
import { OtpInput, countdown, useRetryTimer } from "./otp-controls";
import { RegistrationSuccess } from "@/components/ui/registration-success";
import { authenticatedLoginDestination } from "../domain/return-path";

type Step = "phone" | "otp" | "welcome";
export function LoginForm({ returnTo }: { returnTo?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resend = useRetryTimer();
  const verify = useRetryTimer();
  const otpHeading = useRef<HTMLHeadingElement>(null);
  async function requestCode() {
    if (busy || resend.seconds) return;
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
      if (!response.ok) {
        resend.start(Number(response.headers.get("Retry-After")));
        setError(
          response.status >= 500
            ? "ارسال کد انجام نشد. دوباره تلاش کنید."
            : (body.message ?? "ارسال کد انجام نشد."),
        );
        return;
      }
      setCode("");
      setStep("otp");
      resend.start(body.retryAfterSeconds ?? 60);
      window.setTimeout(() => otpHeading.current?.focus(), 0);
    } catch {
      setError("ارسال کد انجام نشد. اتصال خود را بررسی کنید.");
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || verify.seconds) return;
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
      const body = (await response.json()) as {
        message?: string;
        created?: boolean;
      };
      if (!response.ok) {
        verify.start(Number(response.headers.get("Retry-After")));
        setError(
          response.status >= 500
            ? "بررسی کد انجام نشد. دوباره تلاش کنید."
            : (body.message ?? "کد واردشده معتبر نیست یا منقضی شده است."),
        );
        return;
      }
      if (body.created) {
        setStep("welcome");
        return;
      }
      router.replace(authenticatedLoginDestination(returnTo));
      router.refresh();
    } catch {
      setError("بررسی کد انجام نشد. اتصال خود را بررسی کنید.");
    } finally {
      setBusy(false);
    }
  }

  if (step === "welcome") {
    const destination = authenticatedLoginDestination(returnTo);
    return (
      <RegistrationSuccess
        title="به خانواده لینگوویز خوش اومدی!"
        description="حساب کاربری شما با موفقیت ایجاد شد."
        reassurance="مشاوران آموزشی ما به‌زودی با شما تماس می‌گیرند تا در انتخاب بهترین مسیر یادگیری زبان همراهتان باشند."
        primary={{ href: destination, label: "ورود به پنل کاربری" }}
      />
    );
  }
  return (
    <>
      <p className="auth-eyebrow">ورود امن به لینگوویز</p>
      <h1 id="login-title">ورود با شماره موبایل</h1>
      <p>
        برای ورود، یک کد یک‌بارمصرف کوتاه‌مدت برای شماره شما ارسال می‌شود. ورود
        به معنی رضایت بازاریابی نیست.
      </p>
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
              onChange={(event) => {
                setPhone(event.target.value);
                resend.start(0);
              }}
              inputMode="tel"
              autoComplete="tel-national"
              dir="ltr"
              required
              disabled={busy}
            />
            <button
              className="ui-button ui-button--primary"
              disabled={busy || resend.seconds > 0 || verify.seconds > 0}
              type="submit"
            >
              {resend.seconds || verify.seconds
                ? countdown(Math.max(resend.seconds, verify.seconds))
                : busy
                  ? "در حال ارسال…"
                  : "دریافت کد ورود"}
            </button>
          </>
        ) : (
          <>
            <h2 ref={otpHeading} tabIndex={-1}>
              کد یک‌بارمصرف
            </h2>
            <p>
              کد ارسال‌شده را وارد کنید. پیام پاسخ، وجود یا نبود حساب قبلی را
              مشخص نمی‌کند.
            </p>
            <OtpInput code={code} onCode={setCode} busy={busy} />
            <button
              className="ui-button ui-button--primary"
              disabled={busy || verify.seconds > 0}
              type="submit"
            >
              {verify.seconds
                ? countdown(verify.seconds)
                : busy
                  ? "در حال بررسی…"
                  : "ورود"}
            </button>
            <div className="auth-actions">
              <button
                className="ui-button ui-button--ghost"
                type="button"
                disabled={busy || resend.seconds > 0}
                onClick={requestCode}
              >
                {resend.seconds > 0
                  ? countdown(resend.seconds)
                  : "ارسال دوباره کد"}
              </button>
              <button
                className="ui-button ui-button--ghost"
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep("phone");
                  resend.start(0);
                  setCode("");
                  setError("");
                }}
              >
                تغییر شماره
              </button>
            </div>
            <p className="ui-visually-hidden" aria-live="polite">
              {resend.seconds === 0 ? "امکان ارسال دوباره کد فراهم است." : ""}
            </p>
          </>
        )}
      </form>
    </>
  );
}
