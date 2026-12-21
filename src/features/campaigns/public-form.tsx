"use client";
import { useState, useRef } from "react";
import { Input } from "@/components/ui/forms";
import { Button } from "@/components/ui/actions";
import { RegistrationSuccess } from "@/components/ui/registration-success";
import {
  OtpInput,
  countdown,
  useRetryTimer,
} from "@/features/auth/presentation/otp-controls";
import { formatPhoneForOwner } from "@/features/auth/domain/phone-display";
import { normalizeIranianMobile } from "@/features/auth/domain/phone";
import type { submitCampaign } from "./public-action";
import type { Attempt } from "./public-intake";

type Action = (
  form: FormData,
  attempt: Attempt | null,
) => ReturnType<typeof submitCampaign>;
type Outcome = Extract<Awaited<ReturnType<Action>>, { step: "done" }>;

function CampaignSuccess({ duplicate, message }: Outcome) {
  const configured = message?.trim() ?? "";
  const reassurance =
    "مشاوران آموزشی ما به‌زودی با شما تماس می‌گیرند تا شما را در ادامه مسیر یادگیری زبان راهنمایی کنند.";
  const description = configured
    .replace("ثبت‌نام شما با موفقیت انجام شد!", "")
    .trim();
  const includesContact =
    /(تماس|ارتباط).{0,35}(می[‌ ]?گیر|خواهند گرفت|برقرار می|گرفته خواهد شد)/su.test(
      description,
    );
  return (
    <RegistrationSuccess
      title={
        duplicate
          ? "شما قبلاً در این کمپین ثبت‌نام کرده‌اید."
          : "ثبت‌نام شما با موفقیت انجام شد!"
      }
      description={
        duplicate
          ? ""
          : includesContact
            ? ""
            : description || "از اینکه همراه لینگوویز هستید خوشحالیم."
      }
      reassurance={
        duplicate
          ? "مشاوران آموزشی ما به‌زودی با شما تماس می‌گیرند."
          : includesContact
            ? description
            : reassurance
      }
      primary={{ href: "/", label: "بازگشت به صفحه اصلی" }}
      secondary={{ href: "/courses", label: "مشاهده دوره‌ها" }}
    />
  );
}

export function CampaignForm({
  action,
  title,
}: {
  action: Action;
  title: string;
}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const busy = useRef(false);
  const resend = useRetryTimer();
  const verify = useRetryTimer();

  async function run(intent: "send" | "verify" | "edit", details?: FormData) {
    if (
      busy.current ||
      (intent === "send" && resend.seconds) ||
      (intent === "verify" && verify.seconds)
    )
      return;
    busy.current = true;
    setPending(intent);
    setError("");
    const form = details ?? new FormData();
    if (details) {
      setName(String(details.get("fullName") ?? ""));
      setMobile(String(details.get("mobile") ?? ""));
    } else {
      form.set("fullName", name);
      form.set("mobile", mobile);
    }
    form.set("intent", intent);
    if (intent === "verify") form.set("code", code);
    try {
      const result = await action(form, attempt);
      switch (result.step) {
        case "done":
          setOutcome(result);
          break;
        case "otp":
          setAttempt(result.attempt);
          setCode("");
          resend.start(result.retryAfterSeconds);
          break;
        case "edit":
          setAttempt(null);
          setCode("");
          resend.start(0);
          verify.start(0);
          break;
        case "error":
          setError(result.message);
          if (result.retryAfterSeconds)
            (intent === "verify" ? verify : resend).start(
              result.retryAfterSeconds,
            );
          break;
      }
    } catch {
      setError("اتصال برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      busy.current = false;
      setPending("");
    }
  }
  if (outcome) return <CampaignSuccess {...outcome} />;
  return (
    <form
      noValidate
      aria-busy={!!pending}
      onSubmit={(event) => {
        event.preventDefault();
        if (attempt) void run("verify");
        else void run("send", new FormData(event.currentTarget));
      }}
    >
      <h1>{attempt ? "تأیید شماره موبایل" : title}</h1>
      {error && (
        <p className="campaign-feedback campaign-feedback--error" role="alert">
          {error}
        </p>
      )}
      {attempt ? (
        <div className="campaign-step" key="otp">
          <p>
            کد تأیید به شماره موبایل شما ارسال شد.
            <br />
            <bdi dir="ltr">
              {formatPhoneForOwner(normalizeIranianMobile(mobile) ?? mobile)}
            </bdi>
          </p>
          <OtpInput code={code} onCode={setCode} busy={!!pending} />
          <button
            className="campaign-cta"
            disabled={!!pending || verify.seconds > 0}
          >
            {verify.seconds
              ? countdown(verify.seconds)
              : pending === "verify"
                ? "در حال تأیید…"
                : "تأیید و تکمیل ثبت‌نام"}
          </button>
          <div className="auth-actions">
            <Button
              type="button"
              variant="ghost"
              disabled={!!pending}
              onClick={() => run("edit")}
            >
              {pending === "edit" ? "در حال ویرایش…" : "ویرایش شماره موبایل"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={!!pending || resend.seconds > 0}
              onClick={() => run("send")}
            >
              {resend.seconds
                ? countdown(resend.seconds)
                : pending === "send"
                  ? "در حال ارسال…"
                  : "ارسال مجدد کد"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="campaign-step" key="details">
          <Input
            label="نام و نام خانوادگی"
            name="fullName"
            autoComplete="name"
            defaultValue={name}
            disabled={!!pending}
            maxLength={121}
            required
          />
          <Input
            label="شماره موبایل"
            name="mobile"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            defaultValue={mobile}
            onChange={() => {
              resend.start(0);
            }}
            disabled={!!pending}
            maxLength={48}
            required
          />
          <button
            className="campaign-cta"
            disabled={!!pending || resend.seconds > 0}
          >
            {resend.seconds
              ? countdown(resend.seconds)
              : pending
                ? "در حال ارسال…"
                : "دریافت کد تأیید"}
          </button>
        </div>
      )}
    </form>
  );
}
