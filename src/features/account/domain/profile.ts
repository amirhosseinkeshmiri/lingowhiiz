import { z } from "zod";

export const learnerProfileSchema = z.strictObject({
  displayName: z
    .string()
    .transform((value) => value.trim().replace(/\s+/gu, " "))
    .pipe(
      z
        .string()
        .min(2, "نام نمایشی باید حداقل ۲ نویسه باشد.")
        .max(120, "نام نمایشی نباید بیشتر از ۱۲۰ نویسه باشد."),
    ),
});
