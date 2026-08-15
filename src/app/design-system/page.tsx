import type { Metadata } from "next";
import Image from "next/image";

import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  Inline,
  Input,
  LinkButton,
  RadioGroup,
  Select,
  Skeleton,
  Spinner,
  Stack,
  Textarea,
} from "@/components/ui";
import { officialBrand } from "@/config/brand";

import "./showcase.css";

export const metadata: Metadata = {
  title: "مرجع سیستم طراحی | لینگوویز",
  description: "مرجع داخلی مؤلفه‌ها و توکن‌های رسمی لینگوویز",
  robots: { index: false, follow: false },
};

const colors = [
  ["پس‌زمینه", "background"],
  ["سطح", "surface"],
  ["سرمه‌ای اصلی", "primary"],
  ["زرد ثانویه", "secondary"],
  ["تأکیدی", "accent"],
  ["موفقیت", "success"],
  ["هشدار", "warning"],
  ["خطا", "error"],
  ["اطلاعات", "information"],
] as const;

const spacing = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24] as const;

export default function DesignSystemPage() {
  return (
    <main id="main-content" className="showcase">
      <Container>
        <Stack gap="12">
          <header className="showcase-hero">
            <Badge status="information">مرجع داخلی — بدون ایندکس</Badge>
            <h1>سیستم طراحی راست‌چین لینگوویز</h1>
            <p className="text-body-large">
              این صفحه رفتار بصری و دسترس‌پذیری مؤلفه‌های پایه را با رنگ‌های
              رسمی سرمه‌ای و زرد لینگوویز نشان می‌دهد.
            </p>
            <p className="technical-value">Reference: DS-RTL / v0.2</p>
          </header>

          <ShowcaseSection
            title="نشان رسمی"
            description="فایل تأییدشدهٔ مالک بدون بازطراحی، تغییر رنگ یا برش استفاده می‌شود. قاب ۶۴ در ۶۴ پیکسل کوچک‌ترین اندازهٔ عملی فعلی با توجه به حاشیهٔ شفاف خود فایل است."
          >
            <div className="brand-surface-grid">
              <div className="brand-surface brand-surface--light">
                <Image
                  src={officialBrand.logoPath}
                  width={500}
                  height={500}
                  sizes="112px"
                  alt={`نشان ${officialBrand.englishName}`}
                />
                <span>سطح روشن</span>
              </div>
              <div className="brand-surface brand-surface--dark">
                <Image
                  src={officialBrand.logoPath}
                  width={500}
                  height={500}
                  sizes="112px"
                  alt=""
                />
                <span>سطح سرمه‌ای</span>
              </div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="رنگ‌های معنایی"
            description="هر نمونه از توکن معنایی استفاده می‌کند؛ مؤلفه‌ها به رنگ خام وابسته نیستند."
          >
            <div className="token-grid">
              {colors.map(([label, token]) => (
                <div className="color-token" data-token={token} key={token}>
                  <span className="color-token__swatch" />
                  <strong>{label}</strong>
                  <code dir="ltr">--color-{token}</code>
                </div>
              ))}
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="تایپوگرافی"
            description="مقیاس سیال برای متن فارسی، تیترهای طولانی و ترکیب فارسی و English طراحی شده است."
          >
            <Stack gap="4">
              <p className="text-display">یادگیری، روشن و پیوسته</p>
              <p className="text-h1">تیتر یک برای مهم‌ترین موضوع صفحه</p>
              <p className="text-h2">
                تیتر دو با طولی که در موبایل هم درست می‌شکند
              </p>
              <p className="text-h3">تیتر سه برای بخش‌های اصلی</p>
              <p className="text-body-large">
                متن بزرگ برای مقدمه و توضیح‌های کوتاه و مهم.
              </p>
              <p>
                متن بدنه برای خواندن راحت فارسی با فاصلهٔ سطری مناسب و طول خط
                کنترل‌شده.
              </p>
              <p className="text-small">
                متن کوچک همچنان خوانا می‌ماند و برای توضیح تکمیلی استفاده
                می‌شود.
              </p>
              <p className="text-caption">زیرنویس حداقل ۱۳ پیکسل است.</p>
              <p>
                نمونهٔ ترکیبی: دورهٔ <bdi dir="ltr">English B2 — Fall 2026</bdi>
              </p>
            </Stack>
          </ShowcaseSection>

          <ShowcaseSection
            title="فاصله، شعاع و سایه"
            description="ریتم چهارپیکسلی، شعاع‌های محدود و ارتفاع‌های هدفمند."
          >
            <div className="spacing-list" aria-label="مقیاس فاصله">
              {spacing.map((space) => (
                <div key={space}>
                  <code>{space * 4}px</code>
                  <span style={{ inlineSize: `var(--space-${space})` }} />
                </div>
              ))}
            </div>
            <div className="surface-grid">
              <div className="radius-demo radius-demo--control">کنترل</div>
              <div className="radius-demo radius-demo--card">کارت</div>
              <div className="radius-demo radius-demo--dialog">دیالوگ</div>
              <div className="radius-demo radius-demo--pill">نشان کپسولی</div>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="دکمه‌ها"
            description="همهٔ کنترل‌ها هدف لمسی مناسب، فوکوس آشکار، وضعیت غیرفعال و حالت پردازش دارند."
          >
            <Inline>
              <Button>اصلی</Button>
              <Button variant="secondary">ثانویه</Button>
              <Button variant="outline">دورخط</Button>
              <Button variant="ghost">بی‌زمینه</Button>
              <Button variant="danger">خطر</Button>
              <Button disabled>غیرفعال</Button>
              <Button loading>در حال پردازش</Button>
              <IconButton label="نمایش راهنما">
                <span aria-hidden="true">؟</span>
              </IconButton>
              <LinkButton href="#forms" variant="outline">
                رفتن به فرم‌ها
              </LinkButton>
            </Inline>
          </ShowcaseSection>

          <ShowcaseSection
            id="forms"
            title="کنترل‌های فرم"
            description="برچسب‌ها همیشه دیده می‌شوند و توضیح و خطا با کنترل مرتبط هستند."
          >
            <div className="form-grid">
              <Input
                label="نام نمایشی"
                required
                description="یک نام نمونه برای بررسی تایپوگرافی فارسی"
                defaultValue="زبان‌آموز نمونه"
                autoComplete="name"
              />
              <Input
                label="نشانی ایمیل"
                type="email"
                inputMode="email"
                className="technical-value"
                dir="ltr"
                error="قالب ایمیل را به‌صورت name@example.com وارد کنید."
                defaultValue="invalid-address"
                autoComplete="email"
              />
              <Input
                label="کد مرجع"
                readOnly
                defaultValue="LW-2026-0042"
                className="technical-value"
                dir="ltr"
              />
              <Select label="زبان رابط" defaultValue="fa">
                <option value="fa">فارسی</option>
                <option value="en">English</option>
              </Select>
              <Textarea
                label="یادداشت نمونه"
                optional
                description="این فیلد هیچ داده‌ای ارسال نمی‌کند."
                defaultValue="این متن فقط برای نمایش شکست خط و اندازهٔ مناسب کنترل است."
              />
              <Input
                label="کنترل غیرفعال"
                disabled
                defaultValue="امکان ویرایش ندارد"
              />
            </div>
            <Divider />
            <div className="form-grid">
              <Stack gap="2">
                <Checkbox
                  label="نمایش توضیح‌های بیشتر"
                  description="یک گزینهٔ نمایشی و بدون اثر تجاری"
                  defaultChecked
                />
                <Checkbox label="گزینهٔ غیرفعال" disabled />
              </Stack>
              <RadioGroup
                legend="تراکم نمایشی"
                name="density"
                required
                options={[
                  {
                    value: "comfortable",
                    label: "راحت",
                    description: "فاصلهٔ بیشتر برای خواندن",
                  },
                  {
                    value: "compact",
                    label: "فشرده",
                    description: "مناسب نمایش داده‌های متراکم",
                  },
                  { value: "disabled", label: "غیرفعال", disabled: true },
                ]}
              />
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="بازخورد و وضعیت‌ها"
            description="معنا علاوه بر رنگ، با متن و نقش دسترس‌پذیر منتقل می‌شود."
          >
            <Stack>
              <Alert title="اطلاع‌رسانی">
                <p>این پیام برای ارائهٔ زمینهٔ خنثی استفاده می‌شود.</p>
              </Alert>
              <Alert status="success" title="عملیات نمونه موفق بود" />
              <Alert status="warning" title="نیاز به توجه">
                <p>پیش از ادامه، متن را دوباره بررسی کنید.</p>
              </Alert>
              <Alert status="error" title="خطای نمونه">
                <p>خطا به‌صورت متنی نیز اعلام شده است.</p>
              </Alert>
              <Inline>
                <Badge>خنثی</Badge>
                <Badge status="success">موفق</Badge>
                <Badge status="warning">در انتظار</Badge>
                <Badge status="error">نامعتبر</Badge>
                <Badge status="information">اطلاعات</Badge>
              </Inline>
            </Stack>
          </ShowcaseSection>

          <ShowcaseSection
            title="کارت و بارگذاری"
            description="وضعیت بارگذاری ابعاد پایدار دارد و در حالت کاهش حرکت ثابت می‌شود."
          >
            <div className="surface-grid">
              <Card>
                <h3>کارت نمونه</h3>
                <p>
                  ساختار خنثی برای ارزیابی سطح، مرز، سایه و متن طولانی فارسی
                  بدون وابستگی دامنه‌ای.
                </p>
              </Card>
              <Card aria-label="نمونهٔ بارگذاری">
                <Stack>
                  <Skeleton className="skeleton-title" />
                  <Skeleton />
                  <Skeleton className="skeleton-short" />
                  <Inline>
                    <Spinner />
                    <span>در حال آماده‌سازی نمونه</span>
                  </Inline>
                </Stack>
              </Card>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title="وضعیت خالی و خطا"
            description="متن روشن است و اقدام‌ها نمایشی‌اند، نه جریان کاری ساختگی."
          >
            <div className="surface-grid">
              <EmptyState
                title="هنوز موردی برای نمایش نیست"
                description="این نمونه نشان می‌دهد فضای خالی چگونه توضیح داده می‌شود."
              />
              <ErrorState
                title="نمونه بارگذاری نشد"
                description="پیام خطا علت را جعل نمی‌کند و مسیر بازیابی واقعی ندارد."
              />
            </div>
          </ShowcaseSection>
        </Stack>
      </Container>
    </main>
  );
}

function ShowcaseSection({
  title,
  description,
  children,
  id,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section className="showcase-section" id={id}>
      <header>
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {children}
    </section>
  );
}
