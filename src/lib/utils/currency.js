const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const commaNumberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

/**
 * Format a numeric amount with Indonesian thousands separators.
 * Example: 1652000 -> "1.652.000"
 */
export function formatNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0";
  return numberFormatter.format(Math.round(numeric));
}

/**
 * Format a numeric amount with comma thousands separators (wallet card style).
 * Example: 1652000 -> "1,652,000"
 */
export function formatCommaNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0";
  return commaNumberFormatter.format(Math.round(numeric));
}

/**
 * Format a numeric amount as Indonesian Rupiah.
 * Example: 1652000 -> "Rp1.652.000"
 */
export function formatRupiah(value, { space = false } = {}) {
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? Math.round(numeric) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}Rp${space ? " " : ""}${formatNumber(Math.abs(safe))}`;
}

/** Signed rupiah for transaction rows: +Rp750.000 / -Rp25.000 */
export function formatSignedRupiah(value, type = "expense") {
  const sign = type === "income" ? "+" : "-";
  return `${sign}${formatRupiah(Math.abs(Number(value) || 0))}`;
}

/** Keep only digits from a user-typed currency string. */
export function digitsOnly(value) {
  return String(value ?? "").replace(/\D/g, "");
}

/** Mask a rupiah amount for privacy mode. */
export function maskRupiah() {
  return "Rp•••••••";
}

export function clampPercent(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(100, numeric));
}
