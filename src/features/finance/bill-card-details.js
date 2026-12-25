import { detectBillBrand } from "./finance-data";

const OWNER_LABELS = {
  listrik: "Pelanggan",
  internet: "Pelanggan",
  langganan: "Akun",
  kesehatan: "Peserta",
  rumah: "Rumah",
  pendidikan: "Siswa",
  transportasi: "Penumpang",
  hiburan: "Pemesan",
  lainnya: "Pemilik",
};

const PATTERN_BY_TYPE = {
  listrik: "energy",
  internet: "signal",
  langganan: "spark",
  kesehatan: "care",
  rumah: "home",
  pendidikan: "study",
  transportasi: "lane",
  hiburan: "spotlight",
  lainnya: "ledger",
};

const PACKAGE_BY_BRAND = {
  netflix: "Premium",
  canva: "Pro",
  apple: "One",
  spotify: "Premium",
  youtube: "Premium",
};

const ACCOUNT_PREFIX = {
  netflix: "NF",
  canva: "CV",
  apple: "AP",
  spotify: "SP",
  youtube: "YT",
};

function hashBill(bill) {
  const source = `${bill.id || ""}|${bill.name || ""}|${bill.dueDate || ""}|${bill.amount || ""}`;
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function fillNum(value, length) {
  return String(value).padStart(length, "0").slice(-length);
}

const TARIFFS = ["R1 · 900 VA", "R1M · 1300 VA", "B2 · 4500 VA", "R2 · 3500 VA"];

export function getBillCardDetails(bill) {
  const typeId = bill.typeId && PATTERN_BY_TYPE[bill.typeId] ? bill.typeId : "lainnya";
  const hash = hashBill(bill);
  const n1 = fillNum((hash % 8999) + 1000, 4);
  const n2 = fillNum((Math.floor(hash / 7) % 8999) + 1000, 4);
  const n3 = fillNum((Math.floor(hash / 13) % 8999) + 1000, 4);
  const prefix2 = fillNum((hash % 89) + 10, 2);
  const brand = detectBillBrand(bill.name);
  const brandId = brand?.id || "";
  const lowerName = String(bill.name || "").toLowerCase();

  let label = "Kode Tagihan";
  let value = `TAG-${n1}-${n2.slice(0, 3)}`;
  let metaLabel = "Kategori";
  let metaValue = bill.category || "Lainnya";

  if (typeId === "listrik") {
    label = "ID Pelanggan";
    value = `${prefix2}${n1.slice(0, 2)} ${n2} ${n3}`;
    metaLabel = "Tarif";
    metaValue = TARIFFS[hash % TARIFFS.length];
  } else if (typeId === "internet") {
    label = "ID Pelanggan";
    value = `${prefix2} ${n1} ${n2.slice(0, 3)}`;
    metaLabel = "Layanan";
    metaValue =
      brandId === "xl"
        ? "Seluler 5G"
        : brandId === "indihome" || lowerName.includes("indihome")
          ? "Fiber"
          : "Internet";
  } else if (typeId === "langganan") {
    const accountPrefix = ACCOUNT_PREFIX[brandId] || "LN";
    label = "ID Akun";
    value = `${accountPrefix}-${n1}-${n2.slice(0, 2)}`;
    metaLabel = "Paket";
    metaValue = PACKAGE_BY_BRAND[brandId] || "Langganan";
  } else if (typeId === "kesehatan") {
    label = "No. Peserta";
    value = `000${hash % 10} ${n1} ${n2} ${hash % 10}`;
    metaLabel = "Kelas";
    metaValue = `Kelas ${1 + (hash % 3)}`;
  } else if (typeId === "rumah") {
    const isUtility = ["gas", "lpg", "elpiji", "pdam", "air"].some((key) => lowerName.includes(key));
    if (isUtility) {
      label = "No. Meter";
      value = `MTR-${n1}-${n2.slice(0, 3)}`;
      metaLabel = "Layanan";
      metaValue = lowerName.includes("pdam") || lowerName.includes("air") ? "Air PDAM" : "Gas LPG";
    } else {
      label = "Kode Rumah";
      value = `RMH-${n1}-${n2.slice(0, 3)}`;
      metaLabel = "Kategori";
      metaValue = "Rumah Tangga";
    }
  } else if (typeId === "pendidikan") {
    label = "NIM / NIS";
    value = `20${fillNum(20 + (hash % 9), 2)} ${n1} ${n2}`;
    metaLabel = "Jenjang";
    metaValue = "Pendidikan";
  } else if (typeId === "transportasi") {
    label = "No. Kartu";
    value = `TK-${n1}-${n2.slice(0, 3)}`;
    metaLabel = "Layanan";
    metaValue = "Transportasi";
  } else if (typeId === "hiburan") {
    label = "Kode Tiket";
    value = `HB-${n1}-${n2.slice(0, 2)}`;
    metaLabel = "Akses";
    metaValue = "Hiburan";
  }

  return {
    label,
    value,
    metaLabel,
    metaValue,
    ownerLabel: OWNER_LABELS[typeId],
    pattern: PATTERN_BY_TYPE[typeId],
  };
}

export function getBillMonogram(name) {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const letterWords = words.filter((word) => /^[a-z]/i.test(word));
  if (letterWords.length >= 2) {
    return `${letterWords[0][0]}${letterWords[1][0]}`.toUpperCase();
  }
  const single = letterWords[0] || words[0] || "?";
  if (/^[a-z]/i.test(single)) return single.slice(0, 2).toUpperCase();
  const fallbackWord = words.find((word) => /[a-z]/i.test(word)) || single;
  return fallbackWord.slice(0, 2).toUpperCase();
}
