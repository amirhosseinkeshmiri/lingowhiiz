export function formatRial(value: bigint | number | null | undefined) {
  if (value === null || value === undefined) return null;
  return `${new Intl.NumberFormat("fa-IR").format(value)} ریال`;
}
