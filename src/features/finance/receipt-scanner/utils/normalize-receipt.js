/**
 * Text normalization helpers shared by the receipt parser and validator.
 * Kept free of Next.js aliases so it can run in Node tests and server routes.
 */

const MONTH_NAMES = {
  JAN: 1,
  JANUARI: 1,
  JANUARY: 1,
  FEB: 2,
  FEBRUARI: 2,
  FEBRUARY: 2,
  MAR: 3,
  MARET: 3,
  MARCH: 3,
  APR: 4,
  APRIL: 4,
  MEI: 5,
  MAY: 5,
  JUN: 6,
  JUNI: 6,
  JUNE: 6,
  JUL: 7,
  JULI: 7,
  JULY: 7,
  AGU: 8,
  AGS: 8,
  AGT: 8,
  AGUSTUS: 8,
  AUG: 8,
  AUGUST: 8,
  SEP: 9,
  SEPT: 9,
  SEPTEMBER: 9,
  OKT: 10,
  OKTOBER: 10,
  OCT: 10,
  OCTOBER: 10,
  NOV: 11,
  NOP: 11,
  NOPEMBER: 11,
  NOVEMBER: 11,
  DES: 12,
  DESEMBER: 12,
  DEC: 12,
  DECEMBER: 12,
};

export function normalizeText(text) {
  return String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u00a0\u2000-\u200b\u202f\u205f\u3000]/g, " ")
    .replace(/[\u2012\u2013\u2014\u2212]/g, "-")
    .replace(/[×✕✖]/g, "x")
    .replace(/\t/g, "    ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trimEnd())
    .join("\n");
}

export function monthNumber(token) {
  if (!token) return null;
  return MONTH_NAMES[String(token).toUpperCase().replace(/\./g, "")] || null;
}

/**
 * Parse an Indonesian / international formatted amount.
 * Examples: "Rp 22.000" -> 22000, "22,000.00" -> 22000, "-5.000" -> -5000.
 * Returns null when no numeric value can be read.
 */
export function parseCurrencyAmount(input) {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  let raw = String(input ?? "").trim();
  if (!raw) return null;

  let negative = false;
  if (/^\(.*\)$/.test(raw) || /^-/.test(raw) || /^Rp\.?\s*-/i.test(raw)) {
    negative = true;
  }

  raw = raw
    .replace(/(?:rp\.?|idr|rupiah)/gi, "")
    .replace(/\s+/g, "")
    .replace(/^\((.*)\)$/, "$1")
    .replace(/[^0-9.,]/g, "");

  if (!raw || !/\d/.test(raw)) return null;
  raw = raw.replace(/[.,]+$/, "");
  if (!raw) return null;

  const hasDot = raw.includes(".");
  const hasComma = raw.includes(",");
  let normalized = raw;

  if (hasDot && hasComma) {
    const lastDot = raw.lastIndexOf(".");
    const lastComma = raw.lastIndexOf(",");
    if (lastComma > lastDot) {
      normalized = raw.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = raw.replace(/,/g, "");
    }
  } else if (hasComma) {
    const parts = raw.split(",");
    const last = parts[parts.length - 1];
    const allGroupsThousand = parts.slice(1).every((part) => part.length === 3);
    if (parts.length > 2 && allGroupsThousand) {
      normalized = parts.join("");
    } else if (last.length === 3 && allGroupsThousand) {
      // "22,000" is far more likely to be a price than 22 with 3 decimals.
      normalized = parts.join("");
    } else if (parts.length === 2) {
      normalized = `${parts[0]}.${parts[1]}`;
    } else {
      normalized = raw.replace(/,/g, "");
    }
  } else if (hasDot) {
    const parts = raw.split(".");
    const last = parts[parts.length - 1];
    const allGroupsThousand = parts.slice(1).every((part) => part.length === 3);
    if (parts.length > 2 && allGroupsThousand) {
      normalized = parts.join("");
    } else if (parts.length === 2 && last.length === 3) {
      normalized = parts.join("");
    } else if (parts.length === 2 && last.length <= 2) {
      normalized = `${parts[0]}.${last}`;
    } else {
      normalized = raw.replace(/\./g, "");
    }
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  const rounded = Math.round(parsed * 100) / 100;
  return negative ? -rounded : rounded;
}

export function roundMoney(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
}

const AMOUNT_TOKEN_RE =
  /(?<![A-Z0-9])(?:rp\.?\s*|idr\s*)?\(?-?\d[\d.,]*\d\)?(?:\s*,-)?(?![A-Z0-9%])|(?<![A-Z0-9])(?:rp\.?\s*|idr\s*)\(?-?\d\)?(?![A-Z0-9%])/gi;

/**
 * Pull numeric amounts out of a text fragment. Dates, times, percentages,
 * and alphanumeric codes are blanked first so they are not mistaken for money.
 */
export function extractAmounts(text) {
  let working = String(text ?? "");
  // Blank dates, times, percentages, phone-like codes, and alphanumeric codes.
  working = working
    .replace(/\b\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}\b/g, " ")
    .replace(/\b\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\b/g, " ")
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, " ")
    .replace(/\b(?!(?:RP|IDR|USD|SGD|MYR|RM)(?:\d|\.))[A-Z]{2,}[A-Z0-9\-\/]*\d[A-Z0-9\-\/]*\b/gi, " ")
    .replace(/\b\d+[A-Z][A-Z0-9]*\b/gi, " ");

  const results = [];
  let match;
  AMOUNT_TOKEN_RE.lastIndex = 0;
  while ((match = AMOUNT_TOKEN_RE.exec(working)) !== null) {
    const token = match[0].trim();
    if (!/\d/.test(token)) continue;
    const value = parseCurrencyAmount(token);
    if (value !== null) results.push({ raw: token, value });
  }
  return results;
}

export function lastAmount(text) {
  const amounts = extractAmounts(text);
  return amounts.length ? amounts[amounts.length - 1].value : null;
}

export function toTitleCase(value) {
  const input = String(value ?? "").trim();
  if (!input) return "";
  if (input !== input.toUpperCase()) return input;
  return input
    .toLowerCase()
    .split(" ")
    .map((word) => {
      if (!word) return word;
      if (["rm", "pt", "cv", "tbk", "kfc", "mcd", "xxi", "cgv", "atm"].includes(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}
