const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

export function normalizeDigits(value: string): string {
  return [...value]
    .map((character) => {
      const persianIndex = persianDigits.indexOf(character);
      if (persianIndex >= 0) return String(persianIndex);
      const arabicIndex = arabicDigits.indexOf(character);
      return arabicIndex >= 0 ? String(arabicIndex) : character;
    })
    .join("");
}

export function normalizeIranianMobile(value: string): string | null {
  const normalized = normalizeDigits(value.trim());
  if (!/^[+\d -]+$/.test(normalized)) return null;
  const compact = normalized.replace(/[ -]/g, "");
  const local = compact.startsWith("+98")
    ? `0${compact.slice(3)}`
    : compact.startsWith("98")
      ? `0${compact.slice(2)}`
      : compact;
  return /^09\d{9}$/.test(local) ? `+98${local.slice(1)}` : null;
}
