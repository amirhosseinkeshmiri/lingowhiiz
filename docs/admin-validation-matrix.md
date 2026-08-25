# Admin Validation Matrix

Implementation-backed debugging map for administrator-entered values. Server schemas/actions are authoritative; HTML attributes are only an early browser check. All paths are repository-relative.

## Source key

- `CV`: `src/features/catalog/domain/validation.ts`
- `CA`: `src/features/catalog/application/actions.ts`
- `CC`: `src/features/catalog/application/category-actions.ts`
- `CE`: `src/features/catalog/presentation/course-editor.tsx`
- `IE`: `src/features/catalog/presentation/instructor-editor.tsx` and `src/features/catalog/domain/instructor-errors.ts`
- `BE`: `src/features/catalog/presentation/branch-editor.tsx`
- `MV`: `src/features/media/domain/media-policy.ts`
- `MA`: `src/features/media/application/actions.ts`
- `PV`: `src/features/placement/domain/validation.ts`
- `PA`: `src/features/placement/application/actions.ts`
- `PP`: `src/features/placement/application/publication.ts`
- `CV2`: `src/features/content/domain/validation.ts`
- `CA2`: `src/features/content/application/actions.ts`
- `CTV`: `src/features/contact/domain/validation.ts`
- `CTA`: `src/features/contact/application/admin-actions.ts`
- `CTW`: `src/features/contact/domain/workflow.ts`
- `PS`: `prisma/schema.prisma`

## Instructor

Routes: `/admin/instructors/new`, `/admin/instructors/[instructorId]/edit`. UI order is preserved below.

| Domain     | UI label               | Property            | Type        | Required     | Validation / normalization                                               | DB constraint / relation                        | Public / side effects                               | Source         |
| ---------- | ---------------------- | ------------------- | ----------- | ------------ | ------------------------------------------------------------------------ | ----------------------------------------------- | --------------------------------------------------- | -------------- |
| Instructor | نام نمایشی             | `displayName`       | string      | save+publish | trim; 2–180; any script                                                  | `varchar(180)`, non-null                        | Public; list/detail caches revalidated              | CV, CA, IE, PS |
| Instructor | نامک انگلیسی           | `slug`              | string      | save+publish | trim; 2–140; `^[a-z0-9]+(?:-[a-z0-9]+)*$`                                | `varchar(140)`, unique                          | Public URL/SEO; no redirect for old slug            | CV, CA, IE, PS |
| Instructor | نام                    | `firstName`         | string/null | no           | trim; empty→null; max100                                                 | `varchar(100)`                                  | Stored; current public query relies on displayName  | CV, CA, IE, PS |
| Instructor | نام خانوادگی           | `lastName`          | string/null | no           | trim; empty→null; max120                                                 | `varchar(120)`                                  | Stored; current public query relies on displayName  | CV, CA, IE, PS |
| Instructor | معرفی کوتاه            | `shortBio`          | string/null | publish only | trim; empty→null; max420                                                 | `varchar(420)`                                  | Public                                              | CV, CA, IE, PS |
| Instructor | زندگی‌نامه             | `biography`         | string/null | publish only | trim; empty→null; max10,000                                              | `text`                                          | Public                                              | CV, CA, IE, PS |
| Instructor | سال‌های تجربه تأییدشده | `yearsOfExperience` | int/null    | no           | empty→null; coerced integer >0                                           | `Int?`                                          | Public                                              | CV, CA, IE, PS |
| Instructor | تصویر پروفایل          | `profileMediaId`    | UUID/null   | no           | empty or UUID; on publish asset READY and alt nonempty unless decorative | FK MediaAsset, `onDelete: Restrict`             | Public image; media relation                        | CV, CA, IE, PS |
| Instructor | خلاصه تجربه            | `experienceSummary` | string/null | no           | trim; max4,000                                                           | `text`                                          | Public                                              | CV, CA, IE, PS |
| Instructor | تخصص‌ها                | `expertise[]`       | line list   | publish min1 | CRLF split; trim; blank lines dropped; max50; each 1–180                 | child `varchar(180)`, cascade; order from lines | Public; all children replaced transactionally       | CV, CA, IE, PS |
| Instructor | مدارک مجاز             | `certificates[]`    | line list   | no           | trim/drop blank; max50; each 1–200                                       | child `varchar(200)`, cascade                   | Public only when saved PUBLISHED; children replaced | CV, CA, IE, PS |
| Instructor | عنوان SEO              | `seoTitle`          | string/null | no           | trim; max180                                                             | `varchar(180)`                                  | SEO metadata                                        | CV, CA, IE, PS |
| Instructor | توضیح SEO              | `seoDescription`    | string/null | no           | trim; max320                                                             | `varchar(320)`                                  | SEO metadata                                        | CV, CA, IE, PS |
| Instructor | action buttons         | `intent`            | command     | implicit     | `save/unpublish`→DRAFT; `publish`→PUBLISHED; `archive`→ARCHIVED          | timestamps set/null accordingly                 | controls public visibility; publish permission      | CA, IE, PS     |

No instructor title, language, display-order, direct course-assignment, certificate issuer/year/URL, or structured experience-detail inputs exist. Course assignment is edited from the course form.

## Course and category

| Domain   | UI label        | Property                   | Type                | Required          | Validation / normalization                                                                           | DB constraint / relation                   | Public / side effects                                 | Source         |
| -------- | --------------- | -------------------------- | ------------------- | ----------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------- | -------------- |
| Course   | عنوان دوره      | `title`                    | string              | yes               | trim; 2–180                                                                                          | `varchar(180)`                             | Public                                                | CV, CA, CE, PS |
| Course   | نامک و آدرس     | `slug`                     | string              | yes               | lowercase; space/underscore→hyphen; safe slug 2–140; English-title suggestion                        | `varchar(140)`, unique                     | URL/SEO; old URL not redirected                       | CV, CA, CE, PS |
| Course   | دسته‌بندی       | `categoryId`               | UUID                | yes               | UUID; existing; PUBLISHED required when course publishes                                             | FK restrict                                | Public relationship; category status affects publish  | CV, CA, CE, PS |
| Course   | زبان            | `language`                 | string/null         | no                | trim; max80                                                                                          | `varchar(80)`                              | Public                                                | CV, CA, CE, PS |
| Course   | سطح             | `level`                    | string/null         | no                | trim; max120                                                                                         | `varchar(120)`                             | Public                                                | CV, CA, CE, PS |
| Course   | سن مناسب        | `suitableAgeText`          | string/null         | no                | trim; max160                                                                                         | `varchar(160)`                             | Public                                                | CV, CA, CE, PS |
| Course   | توضیح کوتاه     | `shortDescription`         | string/null         | publish           | trim; max420                                                                                         | `varchar(420)`                             | Public                                                | CV, CA, CE, PS |
| Course   | توضیح کامل      | `fullDescription`          | string/null         | publish           | trim; max10,000                                                                                      | `text`                                     | Public                                                | CV, CA, CE, PS |
| Course   | هدف دوره        | `goal`                     | string/null         | publish           | trim; max4,000                                                                                       | `text`                                     | Public                                                | CV, CA, CE, PS |
| Course   | مخاطبان         | `audience`                 | string/null         | publish           | trim; max320                                                                                         | `varchar(320)`                             | Public                                                | CV, CA, CE, PS |
| Course   | شیوه برگزاری    | `modes[]`                  | enum[]              | min1              | ONLINE/IN_PERSON/PRIVATE/HYBRID; max not separately bounded                                          | compound PK prevents duplicate mode        | Public; IN_PERSON changes branch publish rule         | CV, CA, CE, PS |
| Course   | مدت دوره        | `durationText`             | string/null         | no                | trim; max160                                                                                         | `varchar(160)`                             | Public                                                | CV, CA, CE, PS |
| Course   | تعداد جلسه      | `sessionCount`             | int/null            | no                | localized digits; empty→null; integer >0; Postgres Int max                                           | `Int?`                                     | Public                                                | CV, CA, CE, PS |
| Course   | ظرفیت           | `capacity`                 | int/null            | no                | localized digits; empty→null; integer >0; Postgres Int max                                           | `Int?`                                     | Public                                                | CV, CA, CE, PS |
| Course   | نوع شهریه       | `pricingType`              | enum                | publish non-UNSET | UNSET/FIXED/CONTACT                                                                                  | enum, non-null                             | Public                                                | CV, CA, CE, PS |
| Course   | شهریه           | `priceMinor`               | digit string→BigInt | FIXED             | localized digits/separators; empty stays empty; FIXED requires >0; signed-BigInt max                 | signed `BigInt?`                           | Public                                                | CV, CA, CE, PS |
| Course   | مبلغ تخفیف      | `discountPriceMinor`       | digit string→BigInt | no                | localized digits/separators; if set needs base and `< base`; signed-BigInt max                       | `BigInt?`                                  | Public                                                | CV, CA, CE, PS |
| Course   | واحد پول        | `currency`                 | string/null         | FIXED             | empty or exactly `[A-Z]{3}`                                                                          | `char(3)`                                  | Public                                                | CV, CA, CE, PS |
| Course   | وضعیت ثبت‌نام   | `registrationStatus`       | enum                | select            | CLOSED/CONTACT/OPEN                                                                                  | enum                                       | Public behavior                                       | CV, CA, CE, PS |
| Course   | راهنمای ثبت‌نام | `registrationInstructions` | string/null         | no                | trim; max4,000                                                                                       | `text`                                     | Public                                                | CV, CA, CE, PS |
| Course   | کتاب‌ها         | `books[]`                  | lines               | no                | max50; each 1–200                                                                                    | child title `varchar(200)`                 | Public; replace-all transaction                       | CV, CA, CE, PS |
| Course   | پیش‌نیازها      | `prerequisites[]`          | lines               | no                | max50; each 1–500                                                                                    | child `varchar(500)`                       | Public; replace-all                                   | CV, CA, CE, PS |
| Course   | دستاوردها       | `outcomes[]`               | lines               | publish min1      | max50; each 1–500                                                                                    | child `varchar(500)`                       | Public; replace-all                                   | CV, CA, CE, PS |
| Course   | سرفصل‌ها        | `syllabus[]`               | lines               | no                | max100; each 1–200                                                                                   | child title `varchar(200)`                 | Public; replace-all                                   | CV, CA, CE, PS |
| Course   | مدرس‌ها         | `instructorIds[]`          | UUID[]              | no                | max20; draft rejects ARCHIVED, publish requires PUBLISHED                                            | compound FK/PK, first isLead               | Public relation; replace-all                          | CV, CA, CE, PS |
| Course   | برنامه‌های کلاس | `schedules[]`              | structured rows     | no                | max30; strict start/end `YYYY-MM-DD`; day0–6; start0–1439; end1–1440 and >start; branch select       | child rows; timezone fixed Asia/Tehran     | Public; IN_PERSON publish requires published branch   | CV, CA, CE, PS |
| Course   | تصویر کاور      | `coverMediaId`             | UUID/null           | no                | publish READY and alt/decorative                                                                     | FK restrict                                | Public                                                | CV, CA, CE, PS |
| Course   | گالری           | `galleryMediaIds[]`        | UUID[]              | no                | max30; publish all READY and alt/decorative                                                          | compound PK/FK restrict                    | Public; replace-all                                   | CV, CA, CE, PS |
| Course   | عنوان SEO       | `seoTitle`                 | string/null         | no                | max180                                                                                               | `varchar(180)`                             | metadata                                              | CV, CA, CE, PS |
| Course   | توضیح SEO       | `seoDescription`           | string/null         | no                | max320                                                                                               | `varchar(320)`                             | metadata                                              | CV, CA, CE, PS |
| Course   | دوره ویژه       | `featured`                 | boolean             | no                | checkbox                                                                                             | Boolean                                    | Public selection/ranking                              | CV, CA, CE, PS |
| Course   | action buttons  | `intent`                   | command             | implicit          | save preserves current status; explicit unpublish/restore→DRAFT; publish→PUBLISHED; archive→ARCHIVED | status/timestamps; schedule status follows | Revalidates admin/public lists, new and previous slug | CA, CE, PS     |
| Category | کلید پایدار     | `key`                      | string              | yes               | trim; 2–80; slug pattern                                                                             | `varchar(80)`, unique                      | Internal stable identifier                            | CC, PS         |
| Category | عنوان فارسی     | `title`                    | string              | yes               | trim; 2–160                                                                                          | `varchar(160)`                             | Public                                                | CC, PS         |
| Category | نامک            | `slug`                     | string              | yes               | trim; 2–120; slug pattern                                                                            | `varchar(120)`, unique                     | Public grouping; course cache                         | CC, PS         |
| Category | توضیح کوتاه     | `shortDescription`         | string/null         | no                | trim; max320                                                                                         | `varchar(320)`                             | Public                                                | CC, PS         |
| Category | توضیح کامل      | `description`              | string/null         | no                | trim; max10,000                                                                                      | `text`                                     | Public                                                | CC, PS         |
| Category | ترتیب           | `sortOrder`                | int                 | yes/default       | integer 0–10,000                                                                                     | Int                                        | Public order                                          | CC, PS         |
| Category | وضعیت           | `status`                   | enum                | yes               | DRAFT/PUBLISHED/ARCHIVED; non-DRAFT requires courses.publish                                         | PublicationStatus                          | Public visibility; related course publish eligibility | CC, PS         |

## Branch

| Domain | UI label        | Property                     | Type         | Required                  | Validation / normalization                                                                               | DB constraint / relation | Public / side effects           | Source         |
| ------ | --------------- | ---------------------------- | ------------ | ------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------- | -------------- |
| Branch | عنوان           | `title`                      | string       | yes                       | trim; 2–180                                                                                              | `varchar(180)`           | Public                          | CV, CA, BE, PS |
| Branch | نامک            | `slug`                       | string       | yes                       | shared slug 2–140                                                                                        | `varchar(140)`, unique   | Public URL; old URL no redirect | CV, CA, BE, PS |
| Branch | توضیح کوتاه     | `shortDescription`           | string/null  | publish                   | max420                                                                                                   | `varchar(420)`           | Public                          | CV, CA, BE, PS |
| Branch | توضیح کامل      | `fullDescription`            | string/null  | no                        | max10,000                                                                                                | `text`                   | Public                          | CV, CA, BE, PS |
| Branch | نشانی           | `address`                    | string/null  | publish                   | max500                                                                                                   | `varchar(500)`           | Public                          | CV, CA, BE, PS |
| Branch | تلفن            | `phone`                      | string/null  | phone or email on publish | max32; no format regex                                                                                   | `varchar(32)`            | Public                          | CV, CA, BE, PS |
| Branch | ایمیل           | `email`                      | email/null   | phone or email on publish | trim; email parser                                                                                       | `varchar(254)`           | Public                          | CV, CA, BE, PS |
| Branch | پیوند نقشه      | `mapUrl`                     | URL/null     | no                        | URL; max500                                                                                              | `varchar(500)`           | Public external link            | CV, CA, BE, PS |
| Branch | عرض جغرافیایی   | `latitude`                   | decimal/null | no                        | numeric -90..90; stored string                                                                           | `decimal(9,6)`           | Public map                      | CV, CA, BE, PS |
| Branch | طول جغرافیایی   | `longitude`                  | decimal/null | no                        | numeric -180..180; stored string                                                                         | `decimal(9,6)`           | Public map                      | CV, CA, BE, PS |
| Branch | ساعات کاری      | `businessHours`              | string/null  | no                        | max2,000                                                                                                 | `text`                   | Public                          | CV, CA, BE, PS |
| Branch | تصویر کاور      | `coverMediaId`               | UUID/null    | no                        | publish READY and alt/decorative                                                                         | FK restrict              | Public                          | CV, CA, BE, PS |
| Branch | عنوان/توضیح SEO | `seoTitle`, `seoDescription` | strings/null | no                        | max180/max320                                                                                            | matching varchar         | metadata                        | CV, CA, BE, PS |
| Branch | action          | `intent`                     | command      | implicit                  | save/unpublish→DRAFT; publish→PUBLISHED; action supports archive though current UI has no archive button | status/timestamps        | Revalidates branch list/detail  | CA, BE, PS     |

No create-branch administrator route exists.

## Media

| Domain | UI label    | Property           | Type         | Required                   | Validation / normalization                                                              | DB constraint / relation                                               | Public / side effects                            | Source     |
| ------ | ----------- | ------------------ | ------------ | -------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ | ---------- |
| Media  | فایل        | `file`             | File         | upload yes                 | size >0 and ≤ configured max; JPEG/PNG/WebP MIME+magic; width/height 32–8000            | size Int, dimensions Int, MIME varchar80; generated unique storage key | Public only through allowed asset usage          | MV, MA, PS |
| Media  | نام فایل    | derived `fileName` | string       | derived                    | NFKC; unsafe chars→hyphen; trim punctuation; max180; fallback `image`                   | DB `varchar(240)`                                                      | Admin/display metadata                           | MV, MA, PS |
| Media  | متن جایگزین | `altText`          | string/null  | required unless decorative | trim; max320                                                                            | `varchar(320)`                                                         | Public accessibility metadata                    | MV, MA, PS |
| Media  | توضیح تصویر | `caption`          | string/null  | no                         | trim; max500                                                                            | `varchar(500)`                                                         | Potentially public presentation                  | MV, MA, PS |
| Media  | تزئینی      | `isDecorative`     | boolean      | checkbox                   | if false alt nonempty                                                                   | Boolean                                                                | Changes accessible rendering/publish eligibility | MV, MA, PS |
| Media  | حذف         | `id`               | UUID command | no input                   | UI only if counted refs=0; action rechecks listed refs; FK Restrict remains final guard | relations Restrict                                                     | Deletes storage then DB; permission media.delete | MA, PS     |

`MEDIA_STORAGE_PROVIDER=disabled` fails closed in production. Local storage is development-only. SVG/GIF are rejected. Current delete reference count does not include placement-question relations in its explicit `_count`; the DB restrict relation still prevents deletion but the fallback error is generic (Medium UX mismatch).

## Placement test, question, review

| Domain         | UI label                             | Property                     | Type         | Required     | Validation / normalization                                                             | DB constraint / relation                                      | Public / side effects                   | Source         |
| -------------- | ------------------------------------ | ---------------------------- | ------------ | ------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------- | -------------- |
| Test           | کلید پایدار                          | `key`                        | string       | yes          | trim 2–80; slug pattern                                                                | `varchar(80)`, unique                                         | Internal stable key                     | PV, PA, PS     |
| Test           | عنوان                                | `title`                      | string       | yes          | trim 2–180                                                                             | `varchar(180)`                                                | Public                                  | PV, PA, PS     |
| Test           | نامک                                 | `slug`                       | string       | yes          | shared slug 2–140                                                                      | `varchar(140)`, unique                                        | Public URL                              | PV, PA, PS     |
| Test           | زبان                                 | `language`                   | string       | yes          | trim 2–20                                                                              | `varchar(20)`                                                 | Public/filter                           | PV, PA, PS     |
| Test           | توضیح کوتاه                          | `shortDescription`           | string/null  | no           | max420                                                                                 | `varchar(420)`                                                | Public                                  | PV, PA, PS     |
| Test           | توضیح کامل                           | `fullDescription`            | string/null  | no           | max10,000                                                                              | text                                                          | Public                                  | PV, PA, PS     |
| Test           | راهنمای آزمون                        | `instructions`               | string/null  | publish      | max10,000                                                                              | text                                                          | Public                                  | PV, PP, PS     |
| Test           | محدودیت زمان                         | `timeLimitMinutes`           | int/null     | no           | integer >0                                                                             | Int?                                                          | Runtime policy                          | PV, PA, PS     |
| Test           | تعداد مجاز تلاش                      | `attemptLimit`               | int/null     | no           | integer >0                                                                             | Int?                                                          | Runtime policy                          | PV, PA, PS     |
| Test           | فاصله تلاش مجدد                      | `retakeCooldownHours`        | int/null     | no           | integer ≥0                                                                             | Int?                                                          | Runtime policy                          | PV, PA, PS     |
| Test           | شروع دسترسی                          | `activeFrom`                 | Date/null    | no           | empty or coercible date                                                                | timestamptz                                                   | Runtime availability                    | PV, PA, PS     |
| Test           | پایان دسترسی                         | `activeUntil`                | Date/null    | no           | > activeFrom when both set                                                             | timestamptz                                                   | Runtime availability                    | PV, PA, PS     |
| Test           | تصادفی‌سازی/پیشرفت/بازگشت/ورود/بررسی | seven boolean properties     | boolean      | no           | checkbox exact booleans                                                                | Boolean defaults                                              | Runtime learner/review behavior         | PV, PA, PS     |
| Test           | قواعد سطح                            | `levelRules[]`               | parsed lines | publish min1 | max30; key1–80; title1–160; nonnegative integer bounds; text max2,000; courseIds max20 | child rows/unique test+key/order; recommendations compound PK | Version snapshot/result/recommendations | PV, PA, PP, PS |
| Test           | عنوان/توضیح SEO                      | `seoTitle`, `seoDescription` | strings/null | no           | max180/max320                                                                          | matching varchar                                              | metadata                                | PV, PA, PS     |
| Question       | پرسش                                 | `prompt`                     | string       | yes          | trim 2–10,000                                                                          | text                                                          | Learner/public attempt                  |
| Question       | متن پشتیبان                          | `supportingText`             | string/null  | no           | max10,000                                                                              | text                                                          | Learner/public attempt                  | PV, PA, PS     |
| Question       | مهارت                                | `skillCategoryId`            | UUID         | yes          | UUID; existing; active required at publication                                         | FK restrict                                                   | Skill result                            | PV, PA, PP, PS |
| Question       | دشواری                               | `difficulty`                 | enum         | yes          | six exact values                                                                       | enum                                                          | Admin/result context                    | PV, PA, PS     |
| Question       | امتیاز                               | `scoreWeight`                | int          | yes          | integer 1–10,000                                                                       | Int                                                           | Scoring/private                         | PV, PA, PP, PS |
| Question       | توضیح پاسخ                           | `explanation`                | string/null  | no           | max10,000                                                                              | text                                                          | Admin review only                       | PV, PA, PS     |
| Question       | گزینه‌های A–D                        | `options[4]`                 | strings      | exactly4     | each trim 1–2,000                                                                      | child rows unique question+sortOrder                          | Learner sees options                    | PV, PA, PP, PS |
| Question       | پاسخ درست                            | `correctIndex`               | int          | exactly1     | integer 0–3                                                                            | exactly one `isCorrect` enforced by publication/application   | Private; snapshot immutable             | PV, PA, PP, PS |
| Attempt review | وضعیت بررسی                          | `reviewStatus`               | enum         | yes          | five enum values; explicit transition map                                              | enum                                                          | Private operational; audit logged       | PA, PS         |
| Attempt review | یادداشت داخلی                        | `content`                    | string       | yes          | trim 2–4,000                                                                           | `varchar(4000)`, FK author/attempt restrict                   | Private staff-only; audit logged        | PA, PS         |

Published placement data is an immutable `PlacementTestVersion` snapshot. Publication requires ≥1 active question, positive total score, valid four-option/one-correct questions, active skills, READY media, complete contiguous non-overlapping level coverage from 0 to maximum score, and published recommendation courses.

## Contact administration

| Domain        | UI label      | Property           | Type      | Required | Validation / normalization                                                    | DB constraint / relation   | Public / side effects             | Source            |
| ------------- | ------------- | ------------------ | --------- | -------- | ----------------------------------------------------------------------------- | -------------------------- | --------------------------------- | ----------------- |
| Contact admin | وضعیت         | `status`           | enum      | yes      | NEW/OPEN/IN_PROGRESS/WAITING_FOR_USER/RESOLVED/SPAM/ARCHIVED; CTW transitions | enum; lifecycle timestamps | Private; audit+history            | CTV, CTA, CTW, PS |
| Contact admin | اولویت        | `priority`         | enum      | yes      | LOW/NORMAL/HIGH/URGENT                                                        | enum                       | Private; audit                    | CTV, CTA, PS      |
| Contact admin | مسئول پیگیری  | `assignedToUserId` | UUID/null | no       | empty/null or UUID; target ACTIVE and has contacts.update                     | FK SetNull                 | Private; assignment history/audit | CTV, CTA, PS      |
| Contact admin | یادداشت داخلی | `content`          | string    | yes      | normalize CRLF/trim/trailing line spaces; 2–4,000                             | text                       | Private, never learner/public     | CTV, CTA, PS      |

Public-submission fields are not administrator-entered. Admin filters are read-only query controls: page1–10,000; q≤100; enums; dates `YYYY-MM-DD`; UUID relations; sort enum. CSV export is non-mutating and separately authorized.

## Content

| Domain      | UI label     | Property         | Type              | Required | Validation / normalization                                    | DB constraint / relation | Public / side effects                           | Source                          |
| ----------- | ------------ | ---------------- | ----------------- | -------- | ------------------------------------------------------------- | ------------------------ | ----------------------------------------------- | ------------------------------- |
| Blog        | عنوان        | `title`          | string            | yes      | trim 3–180                                                    | `varchar(180)`           | Public                                          | CV2, CA2, PS                    |
| Blog        | نامک         | `slug`           | string            | yes      | trim 2–120; content slug regex                                | `varchar(120)`, unique   | URL/SEO; old+new paths revalidated, no redirect | CV2, CA2, PS                    |
| Blog        | دسته         | `category`       | enum/null         | no       | empty or 7 exact keys                                         | `varchar(40)`            | Public/filter                                   | CV2, CA2, PS                    |
| Blog        | وضعیت انتشار | `status`         | enum              | yes      | DRAFT/PUBLISHED/ARCHIVED                                      | enum                     | Controls public query and publishedAt           | CV2, CA2, PS                    |
| Blog        | خلاصه        | `excerpt`        | string            | yes      | trim 20–420                                                   | `varchar(420)`           | Public + metadata fallback                      | CV2, CA2, PS                    |
| Blog        | متن مقاله    | `body`           | string            | yes      | trim 40–50,000; bounded Markdown renderer; raw HTML escaped   | DB text/string           | Public                                          | CV2, CA2, safe-markdown.tsx, PS |
| Blog        | عنوان SEO    | `seoTitle`       | string/null       | no       | trim max70                                                    | `varchar(70)`            | metadata                                        | CV2, CA2, PS                    |
| Blog        | توضیح SEO    | `seoDescription` | string/null       | no       | trim max170                                                   | `varchar(170)`           | metadata                                        | CV2, CA2, PS                    |
| Blog        | تاریخ انتشار | `publishedAt`    | derived Date/null | no UI    | first PUBLISHED time retained while published; null otherwise | timestamptz              | Public sorting/visibility                       | CV2, CA2, PS                    |
| FAQ         | پرسش         | `question`       | string            | yes      | trim 5–240                                                    | `varchar(240)`           | Public if PUBLISHED                             | CV2, CA2, PS                    |
| FAQ         | پاسخ         | `answer`         | string            | yes      | trim 10–4,000; plain text                                     | `varchar(4000)`          | Public if PUBLISHED                             | CV2, CA2, PS                    |
| FAQ         | ترتیب نمایش  | `sortOrder`      | int               | yes      | integer 0–10,000                                              | Int                      | Public order                                    | CV2, CA2, PS                    |
| FAQ         | وضعیت        | `status`         | enum              | yes      | DRAFT/PUBLISHED/ARCHIVED                                      | enum                     | Public visibility                               | CV2, CA2, PS                    |
| Testimonial | نقل‌قول      | `quote`          | string            | yes      | trim 10–1,200                                                 | `varchar(1200)`          | Public if PUBLISHED                             | CV2, CA2, PS                    |
| Testimonial | نام نمایشی   | `displayName`    | string/null       | no       | trim max120                                                   | `varchar(120)`           | Public attribution                              | CV2, CA2, PS                    |
| Testimonial | نقش/زمینه    | `context`        | string/null       | no       | trim max180                                                   | `varchar(180)`           | Public attribution                              | CV2, CA2, PS                    |
| Testimonial | تاریخ مرتبط  | `occurredAt`     | ISO date/null     | no       | empty or `YYYY-MM-DD`; stored UTC date                        | `date`                   | Public context; no past/future rule             | CV2, CA2, PS                    |
| Testimonial | ترتیب        | `sortOrder`      | int               | yes      | integer 0–10,000                                              | Int                      | Public order                                    | CV2, CA2, PS                    |
| Testimonial | وضعیت        | `status`         | enum              | yes      | DRAFT/PUBLISHED/ARCHIVED                                      | enum                     | Public visibility                               | CV2, CA2, PS                    |

Blog, FAQ and Testimonial use the same content minima for DRAFT and PUBLISHED; no separate publication-readiness schema exists.

## Roles, permissions, settings

No current administrator-editable form exists. `/admin/roles` is read-only (`src/app/(admin)/admin/(protected)/roles/page.tsx`). Role and permission registries live in `src/features/authorization/domain/roles.ts` and `permissions.ts`; bootstrap is not an admin form. `SiteSetting` and settings permissions exist in `PS`, but there is no settings route/form.

## Text, bidi, normalization, and visibility

| Class                        | Current rule                                                                                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| General catalog/content text | Zod `.trim()`; Persian, Latin and mixed text accepted. Catalog schemas do not explicitly reject control characters. React rendering escapes HTML.                       |
| Contact public text          | Full name/subject whitespace collapsed; messages normalize CRLF/trailing line spaces; C0 control characters rejected. Admin notes normalize plain text.                 |
| Line-list fields             | Split on CRLF/LF, trim each line, discard blanks; ordering follows retained lines.                                                                                      |
| Slug/stable key              | LTR UI; lowercase ASCII letters/digits and single internal hyphens only. Persian, spaces, uppercase, underscore, leading/trailing/double hyphen rejected.               |
| URLs/emails                  | Zod URL/email validation; branch email is not lowercased; public contact email is lowercased.                                                                           |
| Markdown/HTML                | Only Blog body supports the bounded Markdown subset in `src/features/content/presentation/safe-markdown.tsx`; raw HTML is not executed. Other text is plain React text. |
| Private fields               | Contact internal notes, placement review notes/correct answers/scoring, unpublished data and audit metadata are not public.                                             |

## Numeric and date rules

- Positive integers with no explicit application maximum: course sessions/capacity; instructor years; placement time/attempt limit. PostgreSQL `Int` remains the storage bound.
- Nonnegative: placement cooldown; sort order is explicitly 0–10,000; question weight 1–10,000; level scores nonnegative.
- Money accepts arbitrary digit-string length before `BigInt()`; PostgreSQL signed BigInt can reject values outside `-9223372036854775808..9223372036854775807` (Medium mismatch; not changed because a product currency/unit cap is not defined).
- Coordinates accept decimals in geographic ranges, then PostgreSQL `decimal(9,6)` applies precision/scale (Low mismatch for excessive fractional precision; DB may round according to PostgreSQL behavior).
- Placement availability uses browser `datetime-local` and `z.coerce.date()`, stored as `timestamptz`. It has no Jalali input and no explicit timezone in the submitted string; server runtime timezone interpretation applies (Medium operational ambiguity).
- Testimonial date is Gregorian ISO date, stored as `date` at UTC midnight in the action; no future/past rule.
- Course schedule date is Gregorian `YYYY-MM-DD`, stored `date`; time is integer minutes and timezone `Asia/Tehran`.

## Publication, relationships, cache

- Instructor publish: shortBio + biography + ≥1 expertise; optional selected profile media READY and accessible.
- Course publish: short/full description, goal, audience, ≥1 outcome, pricingType non-UNSET; published category; selected instructors/branches published; in-person schedules have branches; selected media READY and accessible.
- Branch publish: shortDescription, address, phone or email; optional media READY and accessible.
- Placement publish: instructions, valid active questions, active skills/media, positive total, full level coverage, published recommendations; creates immutable version.
- Content: choosing PUBLISHED is enough once the same base schema passes.
- Cache actions revalidate relevant public lists/details. Course/instructor/branch old slug paths are not revalidated and no redirects are created; Blog revalidates old path but still creates no redirect.
- Delete behavior: child lists generally cascade with parents; category/course instructor/branch/media associations often Restrict. Admin save actions replace course/instructor child collections transactionally.

## Generic error inventory

| File/form                                                                       | Trigger                             | User diagnosability                                                                                                             |
| ------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/server/errors/action-error.ts`; course, branch, category, media, placement | any `ZodError`                      | Generic «مقادیر فرم کامل یا معتبر نیستند»; underlying issue hidden. Publication/domain `ValidationError`s remain specific.      |
| `src/features/content/application/actions.ts`; Blog/FAQ/Testimonial             | any `ZodError`                      | Same generic error; P2002 slug is specifically Persian.                                                                         |
| `src/features/catalog/application/actions.ts`; Instructor                       | formerly any Zod error              | Fixed: bounded summary plus Persian field errors, retained values, focus, `aria-invalid/describedby`; P2002 slug mapped safely. |
| Course schedule / placement level line parsers                                  | malformed line throws plain `Error` | Falls back to generic “ذخیره ... انجام نشد”; exact line message is currently lost (Medium UX).                                  |
| Contact admin                                                                   | hidden/unexpected error             | generic «انجام عملیات ممکن نشد»; validation/workflow AppErrors are exposed as controlled Persian.                               |

## Application / database mismatch audit

| Severity     | Finding                                                                                                                   | Disposition                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| High (fixed) | Course syllabus validator allowed 500 characters while `CourseSyllabusItem.title` is `varchar(200)`.                      | Application maximum aligned to 200; no DB change.                  |
| High (fixed) | Course-category shared slug allowed 140 while DB is `varchar(120)`.                                                       | Added category-specific max120; no DB change.                      |
| Medium       | Digit strings for money have no signed-BigInt upper bound; DB can reject extreme values.                                  | Documented; no arbitrary product cap invented.                     |
| Medium       | Media delete pre-count omits placement media references, although DB FK Restrict prevents deletion.                       | Integrity remains safe; error may be generic.                      |
| Medium       | Malformed schedule/level-rule parser errors become fallback generic messages.                                             | Documented; instructor-only UX was the evidenced immediate defect. |
| Medium       | Placement `datetime-local` contains no timezone while server coercion creates timestamptz.                                | Documented; no behavior changed.                                   |
| Low          | Branch phone has only max32 despite “verified” UI wording; DB permits the same.                                           | Documentation states no format enforcement.                        |
| Low          | Optional PostgreSQL Int fields rely on DB integer range where app has no max.                                             | Documented; normal values safe.                                    |
| Low          | Course/gallery/instructor UUID arrays are not explicitly deduplicated; compound PK can reject crafted duplicate FormData. | Normal checkbox UI cannot emit duplicate IDs.                      |

## Safe examples and invalid patterns

Every administrator-facing field has a safe example in `docs/admin-data-entry-guide.md`. Non-obvious invalid forms:

- Slug: `General English`, `فارسی`, `two--hyphens`, `-leading`.
- Positive integer: `0`, `-1`, `1.5`.
- Currency: `irr`, `IR`, `IRRR`.
- Schedule: `1405/06/10 | 7 | 20:00 | 19:00`.
- Level range: gap `0–9`, then `11–20`; overlap `0–10`, then `10–20`.
- Media: SVG/GIF, mismatched MIME/magic, either dimension <32 or >8000, empty file, or meaningful image with blank alt.
- Testimonial date: `1405/05/10` (not ISO Gregorian).
