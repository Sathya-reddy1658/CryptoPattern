/** A spreadsheet would run a cell that starts with one of these as a formula, so it is made plain text. Plain numbers are safe. */
const cell = (text: string) =>
  `"${(/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;

export const toCsv = (lines: string[][]) => lines.map((line) => line.map(cell).join(",")).join("\r\n");
