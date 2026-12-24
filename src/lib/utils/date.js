const DAY_MS = 86400000;

export function toDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key) {
  const [year, month, day] = String(key).split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function utcDay(key) {
  const [year, month, day] = String(key).split("-").map(Number);
  return Date.UTC(year, (month || 1) - 1, day || 1);
}

export function diffInDays(laterKey, earlierKey) {
  return Math.round((utcDay(laterKey) - utcDay(earlierKey)) / DAY_MS);
}

export function addDays(key, days) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + Number(days || 0));
  return toDateKey(date);
}

export function getMonthKey(key = toDateKey()) {
  return String(key).slice(0, 7);
}

export function getMonthStartKey(key) {
  return `${getMonthKey(key)}-01`;
}

export function getMonthEndKey(key) {
  const [year, month] = String(key).slice(0, 7).split("-").map(Number);
  const date = new Date(year, month, 0);
  return toDateKey(date);
}

export function shiftMonthKey(monthKey, delta = 0) {
  const [year, month] = String(monthKey).slice(0, 7).split("-").map(Number);
  const date = new Date(year, month - 1 + Number(delta || 0), 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTH_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** "Des 2026" from "2026-12" */
export function formatMonthKey(monthKey, { long = false } = {}) {
  const [year, month] = String(monthKey).slice(0, 7).split("-").map(Number);
  const names = long ? MONTH_LONG : MONTH_SHORT;
  return `${names[(month || 1) - 1]} ${year}`;
}

/** "Kamis, 24 Desember 2026" */
export function formatFullDate(key = toDateKey()) {
  const date = parseDateKey(key);
  return `${DAY_LONG[date.getDay()]}, ${date.getDate()} ${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

/** "24 Des 2026" */
export function formatDateShort(key = toDateKey(), { year = true } = {}) {
  const date = parseDateKey(key);
  const base = `${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
  return year ? `${base} ${date.getFullYear()}` : base;
}

/** "Kam, 24 Des" */
export function formatDateWithDay(key = toDateKey()) {
  const date = parseDateKey(key);
  return `${DAY_SHORT[date.getDay()]}, ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
}

export function getDayOfMonth(key) {
  return parseDateKey(key).getDate();
}

export function getWeekRange(todayKey, weekOffset = 0) {
  const date = parseDateKey(todayKey);
  const mondayIndex = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayIndex + weekOffset * 7);
  const start = toDateKey(date);
  const endDate = parseDateKey(start);
  endDate.setDate(endDate.getDate() + 6);
  const end = toDateKey(endDate);
  return {
    start,
    end,
    monthKey: getMonthKey(start),
    label: `${formatDateShort(start, { year: false })} – ${formatDateShort(end, { year: false })}`,
  };
}

/** "Hari ini" / "Kemarin" / "Sen, 22 Des" for transaction grouping. */
export function getRelativeDayLabel(key, todayKey) {
  const diff = diffInDays(todayKey, key);
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Kemarin";
  return formatDateWithDay(key);
}

/** Due badge copy, relative to today. */
export function getDueMeta(dueDate, todayKey, paid = false) {
  if (paid) return { label: "Lunas", overdue: false, days: null };
  const days = diffInDays(dueDate, todayKey);
  if (days < 0) return { label: `Lewat ${Math.abs(days)} hari`, overdue: true, days };
  if (days === 0) return { label: "Hari ini", overdue: false, days };
  if (days === 1) return { label: "Besok", overdue: false, days };
  return { label: `${days} hari lagi`, overdue: false, days };
}

export function getDaysInMonth(monthKey) {
  const [year, month] = String(monthKey).slice(0, 7).split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

/** Monday-first weekday index (0 = Monday). */
export function getMondayFirstIndex(date) {
  return (date.getDay() + 6) % 7;
}

export function clampDateToMonth(dateKey, monthKey) {
  const start = `${monthKey}-01`;
  const end = getMonthEndKey(monthKey);
  if (dateKey < start) return start;
  if (dateKey > end) return end;
  return dateKey;
}

export const WEEKDAY_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
