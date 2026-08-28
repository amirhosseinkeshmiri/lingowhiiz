export type AdminFieldGuidance = {
  description: string;
  example?: string;
  publication?: string;
};

export function guidanceText(guidance: AdminFieldGuidance) {
  return [
    guidance.description,
    guidance.example ? `مثال: ${guidance.example}` : "",
    guidance.publication ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const courseFieldGuidance = {
  title: {
    description:
      "عنوان نمایشی دوره؛ پس از حذف فاصله‌های ابتدا و انتها باید ۲ تا ۱۸۰ نویسه باشد.",
    example: "دوره جامع مکالمه انگلیسی سطح B1",
  },
  slug: {
    description:
      "آدرس یکتای دوره؛ ۲ تا ۱۴۰ نویسه و فقط حروف کوچک انگلیسی، عدد و خط تیره، بدون فاصله.",
    example: "english-conversation-b1",
  },
  categoryId: {
    description:
      "دسته‌بندی مسیر کشف و فیلتر دوره را تعیین می‌کند. دسته آرشیوشده قابل استفاده نیست.",
    publication: "برای انتشار، دسته‌بندی نیز باید منتشر شده باشد.",
  },
  registrationStatus: {
    description:
      "مشخص می‌کند ثبت‌نام بسته، باز یا نیازمند تماس با آموزشگاه است.",
  },
  modes: {
    description:
      "حداقل یک شیوه برگزاری انتخاب کنید: آنلاین، حضوری، خصوصی یا ترکیبی.",
    publication: "برنامه حضوری هنگام انتشار باید شعبه منتشرشده داشته باشد.",
  },
  shortDescription: {
    description: "خلاصه‌ای حداکثر ۴۲۰ نویسه برای کارت‌ها و معرفی سریع دوره.",
    example: "تقویت مکالمه روزمره با تمرین‌های موقعیت‌محور",
    publication: "برای انتشار الزامی است.",
  },
  language: {
    description: "زبان آموزشی دوره، حداکثر ۸۰ نویسه.",
    example: "انگلیسی",
  },
  level: {
    description: "سطح یا بازه سطح مخاطب، حداکثر ۱۲۰ نویسه.",
    example: "B1 تا B2",
  },
  suitableAgeText: {
    description: "گروه سنی مناسب به زبان طبیعی، حداکثر ۱۶۰ نویسه.",
    example: "بزرگسالان ۱۸ سال به بالا",
  },
  durationText: {
    description: "توصیف قابل‌نمایش طول دوره، حداکثر ۱۶۰ نویسه.",
    example: "۱۲ هفته، هفته‌ای دو جلسه",
  },
  sessionCount: {
    description:
      "عدد صحیح بزرگ‌تر از صفر؛ خالی یعنی تعداد جلسه هنوز مشخص نشده است.",
    example: "24",
  },
  capacity: {
    description:
      "عدد صحیح بزرگ‌تر از صفر؛ خالی یعنی ظرفیت در سامانه مشخص نشده، نه نامحدود.",
    example: "16",
  },
  pricingType: {
    description:
      "برای مبلغ مشخص «مبلغ ثابت» و برای اعلام توسط مشاور «تماس برای شهریه» را انتخاب کنید.",
    publication: "حالت تعیین‌نشده قابل انتشار نیست.",
  },
  priceMinor: {
    description:
      "مبلغ مثبت در واحد انتخاب‌شده؛ برای IRR مبلغ را به ریال وارد کنید. رقم فارسی، عربی یا انگلیسی و جداکننده پذیرفته می‌شود.",
    example: "69000000 ریال (معادل ۶٬۹۰۰٬۰۰۰ تومان)",
    publication: "فقط در حالت مبلغ ثابت الزامی است.",
  },
  discountPriceMinor: {
    description: "مبلغ تخفیف اختیاری و باید از شهریه اصلی کمتر باشد.",
    example: "9500000",
  },
  currency: {
    description:
      "کد سه‌حرفی بزرگ انگلیسی واحد پول؛ در ذخیره به حروف بزرگ تبدیل می‌شود.",
    example: "IRR",
  },
  registrationInstructions: {
    description: "مراحل ثبت‌نام، مشاوره یا اطلاعات تماس؛ حداکثر ۴۰۰۰ نویسه.",
  },
  fullDescription: {
    description:
      "شرح کامل سرفصل، روش اجرا و تجربه یادگیری؛ متن ساده تا ۱۰٬۰۰۰ نویسه.",
    publication: "برای انتشار الزامی است.",
  },
  goal: {
    description: "نتیجه کلی مورد انتظار دوره؛ حداکثر ۴۰۰۰ نویسه.",
    publication: "برای انتشار الزامی است.",
  },
  audience: {
    description: "مخاطبان مناسب دوره و نیازهای آنان؛ حداکثر ۳۲۰ نویسه.",
    publication: "برای انتشار الزامی است.",
  },
  outcomes: {
    description:
      "هر دستاورد در یک خط؛ حداکثر ۵۰ مورد و هر مورد حداکثر ۵۰۰ نویسه.",
    example: "توانایی مکالمه در موقعیت‌های روزمره",
    publication: "برای انتشار حداقل یک دستاورد لازم است.",
  },
  books: {
    description:
      "هر کتاب یا منبع در یک خط؛ حداکثر ۵۰ مورد و هر مورد حداکثر ۲۰۰ نویسه.",
  },
  prerequisites: {
    description:
      "هر پیش‌نیاز در یک خط؛ حداکثر ۵۰ مورد و هر مورد حداکثر ۵۰۰ نویسه.",
  },
  syllabus: {
    description:
      "هر سرفصل در یک خط؛ حداکثر ۱۰۰ مورد و هر مورد حداکثر ۲۰۰ نویسه.",
  },
  instructorIds: {
    description: "حداکثر ۲۰ مدرس غیرآرشیوی قابل انتخاب است.",
    publication: "همه مدرس‌های انتخاب‌شده باید پیش از انتشار منتشر شده باشند.",
  },
  schedules: {
    description:
      "حداکثر ۳۰ برنامه؛ تاریخ میلادی، روز هفته و زمان شروع/پایان معتبر وارد کنید.",
    example: "شروع 2026-09-01، شنبه، 18:00 تا 19:30",
    publication: "کلاس حضوری برای هر برنامه به شعبه منتشرشده نیاز دارد.",
  },
  coverMediaId: {
    description:
      "یک رسانه موجود را به‌عنوان کاور انتخاب می‌کند؛ در این فرم فایل جدید بارگذاری نمی‌شود.",
    publication:
      "رسانه انتخابی باید READY و، مگر در حالت تزئینی، دارای متن جایگزین باشد.",
  },
  galleryMediaIds: {
    description:
      "حداکثر ۳۰ تصویر موجود و غیرآرشیوی انتخاب کنید؛ انتخاب تکراری مجاز نیست.",
    publication: "همه تصاویر باید READY و دارای متن جایگزین یا تزئینی باشند.",
  },
  seoTitle: {
    description:
      "عنوان اختیاری موتور جست‌وجو، حداکثر ۱۸۰ نویسه؛ خالی باشد عنوان دوره استفاده می‌شود.",
  },
  seoDescription: {
    description: "توضیح اختیاری نتیجه جست‌وجو، حداکثر ۳۲۰ نویسه.",
  },
} satisfies Record<string, AdminFieldGuidance>;

export const placementTestFieldGuidance = {
  key: {
    description:
      "شناسه پایدار و یکتا برای استفاده داخلی؛ ۲ تا ۸۰ نویسه و فقط حروف کوچک انگلیسی، عدد و خط تیره.",
    example: "english-general-2026",
  },
  title: {
    description: "عنوانی که زبان‌آموز می‌بیند؛ ۲ تا ۱۸۰ نویسه.",
    example: "آزمون تعیین سطح عمومی انگلیسی",
  },
  slug: {
    description:
      "آدرس عمومی یکتا؛ ۲ تا ۱۴۰ نویسه و فقط حروف کوچک انگلیسی، عدد و خط تیره.",
    example: "general-english-placement",
  },
  language: {
    description:
      "کد یا نام کوتاه زبان آزمون، ۲ تا ۲۰ نویسه؛ برای فیلتر و نسخه منتشرشده استفاده می‌شود.",
    example: "fa",
  },
  shortDescription: {
    description: "معرفی کوتاه آزمون تا ۴۲۰ نویسه.",
  },
  fullDescription: {
    description: "توضیح کامل هدف و ساختار آزمون تا ۱۰٬۰۰۰ نویسه.",
  },
  instructions: {
    description:
      "پیش از شروع، زمان، نحوه پاسخ و محدودیت‌ها را با متن ساده توضیح دهید؛ حداکثر ۱۰٬۰۰۰ نویسه.",
    publication: "برای انتشار الزامی است.",
  },
  timeLimitMinutes: {
    description:
      "مدت آزمون بر حسب دقیقه و عدد صحیح بزرگ‌تر از صفر؛ خالی یعنی بدون محدودیت زمانی سامانه.",
    example: "45",
  },
  attemptLimit: {
    description:
      "حداکثر تعداد تلاش هر زبان‌آموز، عدد صحیح بزرگ‌تر از صفر؛ خالی یعنی سقف تعریف نشده است.",
    example: "3",
  },
  retakeCooldownHours: {
    description:
      "فاصله میان تلاش‌ها بر حسب ساعت، عدد صحیح صفر یا بیشتر؛ صفر یعنی بدون فاصله.",
    example: "24",
  },
  activeFrom: {
    description: "شروع اختیاری دسترسی با تاریخ و ساعت محلی مرورگر.",
  },
  activeUntil: {
    description: "پایان اختیاری دسترسی و باید بعد از زمان شروع باشد.",
  },
  levelRules: {
    description:
      "هر خط: کلید | عنوان | حداقل | حداکثر | توضیح | متن پیشنهاد | شناسه دوره‌ها با کاما. حداکثر ۳۰ سطح.",
    example:
      "a1 | مقدماتی | 0 | 10 | شروع مسیر | دوره پایه | 550e8400-e29b-41d4-a716-446655440000",
    publication:
      "بازه‌ها باید بدون فاصله یا هم‌پوشانی، از صفر تا مجموع امتیاز سؤال‌های فعال را پوشش دهند.",
  },
  seoTitle: {
    description: "عنوان اختیاری SEO تا ۱۸۰ نویسه.",
  },
  seoDescription: {
    description: "توضیح اختیاری SEO تا ۳۲۰ نویسه.",
  },
} satisfies Record<string, AdminFieldGuidance>;

export const placementQuestionFieldGuidance = {
  prompt: {
    description: "صورت سؤال، پس از trim بین ۲ تا ۱۰٬۰۰۰ نویسه.",
  },
  supportingText: {
    description: "متن زمینه اختیاری تا ۱۰٬۰۰۰ نویسه.",
  },
  mediaId: {
    description:
      "تصویر موجود اختیاری برای همراهی سؤال؛ فایل جدید را ابتدا در بخش رسانه بارگذاری کنید.",
    publication: "برای انتشار، رسانه انتخابی باید در وضعیت READY باشد.",
  },
  skillCategoryId: {
    description: "مهارتی که این سؤال می‌سنجد؛ برای انتشار باید فعال باشد.",
  },
  difficulty: {
    description:
      "سطح دشواری برای تحلیل مدیریتی و نتیجه؛ یکی از شش سطح تعریف‌شده.",
  },
  scoreWeight: {
    description:
      "عدد صحیح ۱ تا ۱۰٬۰۰۰؛ در مجموع امتیاز و بازه‌های سطح اثر دارد.",
    example: "1",
  },
  explanation: {
    description:
      "توضیح اختیاری پاسخ برای بررسی مدیر، تا ۱۰٬۰۰۰ نویسه و برای زبان‌آموز نمایش داده نمی‌شود.",
  },
  options: {
    description:
      "هر سؤال باید دقیقاً چهار گزینه غیرخالی، هرکدام حداکثر ۲۰۰۰ نویسه، و دقیقاً یک پاسخ صحیح داشته باشد.",
  },
} satisfies Record<string, AdminFieldGuidance>;

export const mediaFieldGuidance = {
  file: {
    description:
      "فقط JPG، PNG یا WebP واقعی؛ MIME و امضای فایل باید یکسان و هر بُعد بین ۳۲ تا ۸۰۰۰ پیکسل باشد.",
  },
  altText: {
    description:
      "برای تصویر معنادار، محتوای تصویر را کوتاه و دقیق در حداکثر ۳۲۰ نویسه توصیف کنید.",
    example: "زبان‌آموزان در کلاس مکالمه انگلیسی",
  },
  caption: {
    description: "توضیح نمایشی اختیاری تصویر تا ۵۰۰ نویسه.",
  },
  isDecorative: {
    description:
      "فقط وقتی تصویر هیچ اطلاعاتی منتقل نمی‌کند فعال کنید؛ در این حالت متن جایگزین لازم نیست.",
  },
} satisfies Record<string, AdminFieldGuidance>;
