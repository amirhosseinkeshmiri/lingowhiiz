# SEP payments and discount codes

Lingowhiiz uses Saman Electronic Payment (SEP) for the single-course checkout unlocked by an approved placement request. `Course.priceRial` is already stored in Rials; no Toman-to-Rial multiplication occurs.

The automatic `suggestedCourseId` remains historical placement output. Approval explicitly stores the interview decision in `PlacementApprovalRequest.approvedCourseId`, creates one `PaymentOrder` from that final course, and snapshots its price. Existing approved requests are backfilled to their prior suggestion because no separate historic interview decision exists; missing orders are provisioned lazily from the approved course. A valid global discount code can be applied by staff or the owning learner while the order is unpaid. Codes are normalized to uppercase, can be percentage or fixed Rial values, and support active, start, and expiry controls. Percentage calculations use integer division and round down to a Rial. Successful usage is the count of paid orders referencing the code; failed attempts do not count. V1 has no maximum-use or course-targeting engine.

Each paid gateway try has an immutable `PaymentAttempt` quote and UUID `ResNum`. The runtime requests a token from SEP, returns only the trusted SEP payment URL, accepts the URL-encoded callback, checks its amount against the attempt, and verifies `RefNum` server-to-server. A unique database constraint protects `RefNum`; verification and order finalization run in a serializable transaction. A zero-payable discounted order is finalized locally as `FREE_DISCOUNT` and never sends amount zero to SEP. There is currently no enrollment model, so payment completion is persisted and surfaced in learner/admin UI without inventing an LMS subsystem.

## گزارش مالی مدیریت

بخش «مالی» یک گزارش کاملاً خواندنی برای مدیرانی است که دسترسی مشاهده درخواست‌های تأیید دوره را دارند. درآمد فقط از سفارش‌های `PAID` و بر اساس زمان `paidAt` محاسبه می‌شود. مبلغ اولیه، تخفیف و مبلغ خالص از تصویر ثابت همان سفارش خوانده می‌شوند، نه از قیمت فعلی دوره. تکمیل‌های `FREE_DISCOUNT` در گزارش دیده می‌شوند اما درآمد نقدی محسوب نمی‌شوند.

مدیر می‌تواند گزارش را بر اساس بازه تاریخ، دوره، زبان، دسته‌بندی، نوع پرداخت و جست‌وجو محدود و همان نتیجه را به Excel صادر کند. خروجی شامل تراکنش‌ها و خلاصه همان فیلترهاست. این بخش امکان تغییر مبلغ، تأیید مجدد درگاه، ثبت پرداخت دستی یا بازگشت وجه ندارد.

Runtime configuration:

- `SEP_TERMINAL_ID` — server-only merchant terminal identifier.
- `SEP_CALLBACK_URL` — exact absolute callback URL, normally `https://lingowhiiz.com/api/payments/sep/callback`.
- `APP_URL` — its hostname must match the callback; HTTPS is mandatory in production.

The exact callback URL must also be registered with SEP. Missing SEP variables do not break builds or imports; initiation returns a controlled provider error. Provider requests occur only after an explicit learner action, use a 12-second timeout, and tests mock `fetch`. Tokens, terminal credentials, raw callback bodies, and full phone numbers are not audit-logged.

Refunds, reversals, carts, multiple-course checkout, course-scoped campaigns, and redemption caps are outside V1. Real gateway verification requires deployed migration, merchant credentials, callback registration, and an explicitly authorized low-risk payment.
