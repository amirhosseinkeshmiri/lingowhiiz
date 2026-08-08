export function neutralizeCsvCell(value: string) {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}

export function encodeCsvCell(value: string) {
  return `"${neutralizeCsvCell(value).replaceAll('"', '""')}"`;
}

export function rowsToCsv(rows: readonly (readonly string[])[]) {
  return `\uFEFF${rows.map((row) => row.map(encodeCsvCell).join(",")).join("\r\n")}\r\n`;
}
