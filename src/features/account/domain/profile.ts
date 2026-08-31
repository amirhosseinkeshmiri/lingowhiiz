import { z } from "zod";

const normalizedPersianName = z.preprocess(
  (value) =>
    typeof value === "string"
      ? value.trim().replace(/[\t\n\r ]+/gu, " ") || null
      : value,
  z
    .string()
    .min(2, "این نام باید حداقل ۲ نویسه باشد.")
    .max(60, "این نام نباید بیشتر از ۶۰ نویسه باشد.")
    .regex(
      /^[\p{L}\p{M}]+(?:[ \u200c-][\p{L}\p{M}]+)*$/u,
      "فقط حروف فارسی و جداکننده‌های معمول نام مجاز است.",
    )
    .refine(
      (value) =>
        !/\p{N}/u.test(value) &&
        [...value.matchAll(/\p{L}/gu)].every(([letter]) =>
          /\p{Script=Arabic}/u.test(letter),
        ),
      "نام باید با حروف فارسی نوشته شود.",
    )
    .nullable(),
);

export const learnerProfileSchema = z.strictObject({
  firstName: normalizedPersianName,
  lastName: normalizedPersianName,
});
