export function neutralizeCsvCell(value: string) {
  return /^[\s\u0000-\u001f\u007f-\u009f\u200b\u2060\ufeff]*[=+\-@]/u.test(
    value,
  )
    ? `'${value}`
    : value;
}

export function encodeCsvCell(value: string) {
  return `"${neutralizeCsvCell(value).replaceAll('"', '""')}"`;
}

export function rowsToCsv(rows: readonly (readonly string[])[]) {
  return `\uFEFF${rows.map((row) => row.map(encodeCsvCell).join(",")).join("\r\n")}\r\n`;
}
