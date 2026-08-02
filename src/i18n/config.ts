export const defaultLocale = "fa" as const;
export const supportedLocales = [defaultLocale, "en"] as const;

export type Locale = (typeof supportedLocales)[number];
