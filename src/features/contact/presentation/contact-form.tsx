"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Input, Select, Textarea } from "@/components/ui";

type FieldErrors = Record<string, string>;

export function ContactForm({
  courses,
  defaults,
  attribution,
}: {
  courses: readonly { id: string; title: string }[];
  defaults: { fullName: string; phoneNumber: string };
  attribution: Record<string, string>;
}) {
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    setFieldErrors({});
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch("/api/contact-submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const payload = (await response.json()) as {
        error?: { message?: string; fieldErrors?: FieldErrors };
      };
      if (!response.ok) {
        setError(payload.error?.message ?? "ارسال درخواست انجام نشد.");
        setFieldErrors(payload.error?.fieldErrors ?? {});
        return;
      }
      setSuccess(true);
    } catch {
      setError("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setPending(false);
    }
  }

  if (success)
    return (
      <section
        className="contact-success"
        aria-labelledby="contact-success-title"
      >
        <p className="home-eyebrow">درخواست ثبت شد</p>
        <h2 id="contact-success-title">پیام شما دریافت شد.</h2>
        <p>
          درخواست برای بررسی ثبت شده است. این تأیید به معنی ارسال پیامک یا ایمیل
          نیست و زمان پاسخ مشخصی را تضمین نمی‌کند.
        </p>
        <div className="contact-actions">
          <Link href="/courses">مشاهده دوره‌ها</Link>
          <Link href="/placement-test">آزمون تعیین سطح</Link>
          <Link href="/">صفحه اصلی</Link>
        </div>
      </section>
    );

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {error ? (
        <div className="ui-alert ui-alert--error" role="alert" tabIndex={-1}>
          <strong>ارسال فرم نیاز به اصلاح دارد.</strong>
          <p>{error}</p>
        </div>
      ) : null}
      <div className="contact-form-grid">
        <div className="contact-form-field contact-form-field--name">
          <Input
            name="fullName"
            label="نام و نام خانوادگی"
            defaultValue={defaults.fullName}
            autoComplete="name"
            minLength={2}
            maxLength={160}
            required
            error={fieldErrors.fullName}
          />
        </div>
        <div className="contact-form-field contact-form-field--phone">
          <Input
            name="phoneNumber"
            label="شماره موبایل"
            description="شماره موبایل ایران را با یکی از قالب‌های رایج وارد کنید."
            defaultValue={defaults.phoneNumber}
            autoComplete="tel"
            inputMode="tel"
            dir="ltr"
            required
            error={fieldErrors.phoneNumber}
          />
        </div>
        <div className="contact-form-field contact-form-field--email">
          <Input
            name="email"
            label="ایمیل"
            type="email"
            autoComplete="email"
            dir="ltr"
            maxLength={254}
            optional
            error={fieldErrors.email}
          />
        </div>
        <div className="contact-form-field contact-form-field--contact-method">
          <Select
            name="preferredContactMethod"
            label="روش تماس ترجیحی"
            description="این انتخاب فقط ترجیح شماست و روش یا زمان پاسخ را تضمین نمی‌کند."
            defaultValue="NO_PREFERENCE"
            required
            error={fieldErrors.preferredContactMethod}
          >
            <option value="NO_PREFERENCE">بدون ترجیح</option>
            <option value="PHONE">تماس تلفنی</option>
            <option value="SMS">پیامک</option>
            <option value="EMAIL">ایمیل</option>
          </Select>
        </div>
        <div className="contact-form-field contact-form-field--course">
          <Select
            name="courseId"
            label="دوره مرتبط"
            defaultValue=""
            optional
            error={fieldErrors.courseId}
          >
            <option value="">بدون انتخاب</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </div>
        <div className="contact-form-field contact-form-field--subject">
          <Input
            name="subject"
            label="موضوع"
            minLength={3}
            maxLength={160}
            required
            error={fieldErrors.subject}
          />
        </div>
        <div className="contact-form-field contact-form-field--message">
          <Textarea
            name="message"
            label="پیام"
            description="از درج رمز، کد ورود یا اطلاعات مالی خودداری کنید."
            rows={6}
            minLength={10}
            maxLength={5_000}
            required
            error={fieldErrors.message}
          />
        </div>
        <p className="contact-privacy-note">
          اطلاعات این فرم فقط برای بررسی و پاسخ به درخواست شما ثبت می‌شود. ارسال
          فرم به معنی رضایت برای بازاریابی یا عضویت خبرنامه نیست.
        </p>
        <div className="contact-form-actions">
          <button
            className="ui-button ui-button--primary ui-button--large"
            type="submit"
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "در حال ثبت…" : "ثبت درخواست"}
          </button>
        </div>
      </div>
      <div className="contact-honeypot" aria-hidden="true">
        <label htmlFor="contact-website">وب‌سایت</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      <input type="hidden" name="sourcePage" value="/contact" />
      {Object.entries(attribution).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </form>
  );
}
