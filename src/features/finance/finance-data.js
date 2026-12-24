/**
 * Static finance taxonomy: bill types, transaction categories, and budgets.
 * All labels and visual tokens live here so UI, seed data, and selectors agree.
 */

export const BILL_TYPES = {
  kesehatan: {
    label: "Kesehatan",
    budgetId: "kesehatan",
    tone: "green",
    icon: "heart-pulse",
    iconVariant: "white-green",
  },
  langganan: {
    label: "Langganan",
    budgetId: "hiburan",
    tone: "red",
    icon: "clapperboard",
    iconVariant: "black-red",
  },
  internet: {
    label: "Internet",
    budgetId: "tagihan",
    tone: "blue",
    icon: "wifi",
    iconVariant: "white-blue",
  },
  rumah: {
    label: "Rumah Tangga",
    budgetId: "tagihan",
    tone: "orange",
    icon: "house",
    iconVariant: "coral",
  },
  listrik: {
    label: "Listrik",
    budgetId: "tagihan",
    tone: "sky",
    icon: "zap",
    iconVariant: "blue",
  },
  pendidikan: {
    label: "Pendidikan",
    budgetId: "pendidikan",
    tone: "teal",
    icon: "graduation-cap",
    iconVariant: "white-ink",
  },
  transportasi: {
    label: "Transportasi",
    budgetId: "transport",
    tone: "navy",
    icon: "bus",
    iconVariant: "navy-blue",
  },
  hiburan: {
    label: "Hiburan",
    budgetId: "hiburan",
    tone: "teal",
    icon: "ticket",
    iconVariant: "teal",
  },
  lainnya: {
    label: "Lainnya",
    budgetId: "lainnya",
    tone: "charcoal",
    icon: "receipt-text",
    iconVariant: "dark-blue",
  },
};

export const BILL_TONE_CLASS = {
  green: "bill-card--green",
  red: "bill-card--red",
  blue: "bill-card--blue",
  orange: "bill-card--orange",
  sky: "bill-card--sky",
  teal: "bill-card--teal",
  dark: "bill-card--dark",
  charcoal: "bill-card--charcoal",
  navy: "bill-card--navy",
};

export const TRANSACTION_CATEGORIES = {
  makan: {
    label: "Makan & Minuman",
    icon: "utensils",
    tile: "soft-orange",
    tone: "orange",
    budgetable: true,
  },
  transport: {
    label: "Transportasi",
    icon: "bus",
    tile: "soft-blue",
    tone: "blue",
    budgetable: true,
  },
  hiburan: {
    label: "Hiburan",
    icon: "ticket",
    tile: "soft-red",
    tone: "red",
    budgetable: true,
  },
  belanja: {
    label: "Belanja",
    icon: "shopping-bag",
    tile: "soft-blue",
    tone: "blue",
    budgetable: true,
  },
  pendidikan: {
    label: "Pendidikan",
    icon: "book-open",
    tile: "soft-teal",
    tone: "teal",
    budgetable: true,
  },
  kesehatan: {
    label: "Kesehatan",
    icon: "heart-pulse",
    tile: "soft-green",
    tone: "green",
    budgetable: true,
  },
  tagihan: {
    label: "Tagihan & Utilitas",
    icon: "receipt-text",
    tile: "soft-navy",
    tone: "navy",
    budgetable: true,
  },
  lainnya: {
    label: "Lainnya",
    icon: "wallet",
    tile: "soft-navy",
    tone: "navy",
    budgetable: true,
  },
  pemasukan: {
    label: "Pemasukan",
    icon: "arrow-down-left",
    tile: "soft-green",
    tone: "green",
    budgetable: false,
  },
};

export const BUDGET_ORDER = [
  "makan",
  "transport",
  "hiburan",
  "belanja",
  "pendidikan",
  "kesehatan",
  "tagihan",
];

export const BUDGET_TONE = {
  makan: "orange",
  transport: "blue",
  hiburan: "red",
  belanja: "sky",
  pendidikan: "teal",
  kesehatan: "green",
  tagihan: "navy",
  lainnya: "charcoal",
};

export const INCOME_CATEGORIES = [
  { id: "gaji", label: "Gaji / Upah", icon: "wallet", tile: "soft-green" },
  { id: "beasiswa", label: "Beasiswa", icon: "award", tile: "soft-blue" },
  { id: "uang-saku", label: "Uang Saku", icon: "gift", tile: "soft-amber" },
  { id: "freelance", label: "Freelance", icon: "laptop", tile: "soft-teal" },
  { id: "lainnya", label: "Pemasukan Lain", icon: "arrow-down-left", tile: "soft-green" },
];

export function resolveBillType(typeId) {
  return BILL_TYPES[typeId] || BILL_TYPES.lainnya;
}

export function resolveTransactionCategory(categoryId) {
  return TRANSACTION_CATEGORIES[categoryId] || TRANSACTION_CATEGORIES.lainnya;
}

/**
 * Brand recognition rules for the smart bill creation sheet ("Canva dikenali").
 * Matches common Indonesian & digital subscription merchants to icons and card tones.
 */
export const BILL_BRANDS = [
  {
    id: "canva",
    label: "Canva",
    keywords: ["canva"],
    typeId: "langganan",
    category: "Langganan",
    tone: "teal",
    icon: "brand-canva",
    iconVariant: "teal",
  },
  {
    id: "netflix",
    label: "Netflix",
    keywords: ["netflix"],
    typeId: "langganan",
    category: "Langganan",
    tone: "red",
    icon: "brand-netflix",
    iconVariant: "black-red",
  },
  {
    id: "bpjs",
    label: "BPJS Kesehatan",
    keywords: ["bpjs"],
    typeId: "kesehatan",
    category: "Kesehatan",
    tone: "green",
    icon: "brand-bpjs",
    iconVariant: "white-green",
  },
  {
    id: "xl",
    label: "Paket Data XL",
    keywords: ["xl", "axiata", "paket data"],
    typeId: "internet",
    category: "Internet",
    tone: "blue",
    icon: "brand-xl",
    iconVariant: "white-blue",
  },
  {
    id: "indihome",
    label: "IndiHome",
    keywords: ["indihome", "telkomsel", "biznet", "first media", "myrepublic"],
    typeId: "internet",
    category: "Internet",
    tone: "orange",
    icon: "brand-indihome",
    iconVariant: "coral",
  },
  {
    id: "pln",
    label: "Listrik PLN",
    keywords: ["pln", "listrik", "token"],
    typeId: "listrik",
    category: "Rumah Tangga",
    tone: "sky",
    icon: "brand-pln",
    iconVariant: "blue",
  },
  {
    id: "apple",
    label: "Apple One",
    keywords: ["apple", "icloud"],
    typeId: "langganan",
    category: "Langganan",
    tone: "dark",
    icon: "brand-apple",
    iconVariant: "black-white",
  },
  {
    id: "spotify",
    label: "Spotify",
    keywords: ["spotify"],
    typeId: "langganan",
    category: "Langganan",
    tone: "green",
    icon: "play",
    iconVariant: "white-green",
  },
  {
    id: "youtube",
    label: "YouTube Premium",
    keywords: ["youtube", "yt"],
    typeId: "langganan",
    category: "Langganan",
    tone: "red",
    icon: "play",
    iconVariant: "black-red",
  },
  {
    id: "gas",
    label: "Gas LPG",
    keywords: ["gas", "lpg", "elpiji", "pdam", "air"],
    typeId: "rumah",
    category: "Rumah Tangga",
    tone: "charcoal",
    icon: "house",
    iconVariant: "dark-blue",
  },
];

export function detectBillBrand(name) {
  const normalized = String(name || "").trim().toLowerCase();
  if (normalized.length < 2) return null;
  for (const brand of BILL_BRANDS) {
    if (brand.keywords.some((kw) => normalized.includes(kw))) {
      return brand;
    }
  }
  return null;
}
