"use client";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/forms";
import { normalizeDigits } from "../domain/phone";
import { OTP_CODE_MAX_LENGTH } from "../domain/otp-policy";

export function useRetryTimer() {
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);
  return {
    seconds,
    start: (duration: number) => {
      setDeadline(duration ? Date.now() + duration * 1000 : 0);
      setSeconds(duration);
    },
  };
}
export function countdown(seconds: number) {
  return `تلاش دوباره تا ${seconds.toLocaleString("fa-IR")} ثانیه`;
}
export function OtpInput({
  code,
  onCode,
  busy,
}: {
  code: string;
  onCode: (value: string) => void;
  busy: boolean;
}) {
  return (
    <Input
      id="otp"
      className="auth-otp"
      label="کد تأیید پیامک‌شده"
      value={code}
      onChange={(event) =>
        onCode(
          normalizeDigits(event.target.value)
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
  );
}
