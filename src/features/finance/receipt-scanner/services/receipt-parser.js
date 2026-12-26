/**
 * Deterministic Indonesian-first receipt parser.
 * Converts raw OCR text into a structured draft. Missing information is
 * returned as null; nothing is fabricated when the receipt is unclear.
 */

import {
  extractAmounts,
  lastAmount,
  monthNumber,
  normalizeText,
  parseCurrencyAmount,
  roundMoney,
  toTitleCase,
} from "../utils/normalize-receipt.js";
import { calculateReceiptTotals } from "../utils/calculate-receipt-total.js";
import { TRANSACTION_CATEGORIES } from "../../finance-data.js";

const MAX_ITEM_LINES = 180;

const SUMMARY_LABEL = {
  subtotal:
    /\b(sub\s*[- ]?total|total\s+harga|jumlah\s+belanja|nilai\s+belanja|total\s+belanja\s+kotor|dpp\s+nilai\s+lain)\b/i,
  discount:
    /\b(diskon|discount|potongan(?:\s+harga)?|voucher|kupon|promo|hemat|rebate|cashback)\b/i,
  tax: /\b(ppn|pajak|tax|vat|gst)\b/i,
  service:
    /\b(service(?:\s+charge)?|biaya\s+layanan|biaya\s+servis|service\s+fee|biaya\s+admin(?:\s+layanan)?)\b/i,
  total:
    /\b(grand\s*total|total\s+(?:bayar|pembayaran|belanja|tagihan|akhir|keseluruhan|transaksi|nota|struk|nett?|due)|jumlah\s+(?:bayar|pembayaran|tagihan)|amount\s+due|net\s+total|total)\b/i,
};

const TOTAL_EXCLUSION =
  /\b(total\s+(?:item|items|qty|barang|unit|hemat|diskon|discount|potongan|ppn|pajak|tax|service|layanan)|sub\s*total|subtotal)\b/i;

const NON_ITEM_LINE =
  /\b(sub\s*[- ]?total|subtotal|grand\s*total|total|jumlah|diskon|discount|potongan|hemat|voucher|kupon|promo|ppn|pajak|tax|vat|gst|dpp|service|servis|layanan|biaya|admin|rounding|pembulatan|tunai|cash|kembali|change|debit|kredit|credit|qris|gopay|go-pay|ovo|dana|shopeepay|shopee\s*pay|linkaja|link\s*aja|isaku|doku|transfer|bank|bca|bni|bri|mandiri|permata|cimb|visa|mastercard|jcb|flazz|e-?money|tapcash|bayar|payment|npwp|struk|receipt|invoice|nota|kasir|cashier|operator|tanggal|tgl|date|waktu|time|table|meja|antrian|queue|pelanggan|customer|member|poin|point|telp|telepon|phone|jl\.?|jalan|rt\b|rw\b|kec\b|kel\b|kota\b|kab\b|www\.|http|email|instagram|terima\s*kasih|thank|selamat|datang|welcome|harga|price|qty|nama\s*barang|nama\s*item|kode\s*barang|barcode|sku|ref\b|order|no\.?\s*(struk|nota|trx|transaksi|order|bon|receipt|invoice)|whatsapp|wa\b)\b/i;

const KNOWN_MERCHANTS =
  /(indomaret|alfamart|alfamidi|alfamart|superindo|hypermart|transmart|carrefour|ranch\s*market|farmers\s*market|lottemart|hero|yogya|griya|minimarket|supermarket|hypermarket|swalayan|toko|mart|starbucks|kfc|mcd|mcdonald|burger\s*king|pizza\s*hut|warung|rumah\s*makan|rm\b|depot|kopi|cafe|coffee|resto|restoran|restaurant|apotek|kimia\s*farma|guardian|watsons|bakery|donat|sushi|ramen|gacoan|hokben|solaria|chatime|mixue|janji\s*jiwa|kenangan|pertamina|spbu|gramedia|pln|telkom|indihome)/i;

const MERCHANT_NOISE =
  /\b(struk|receipt|nota|bon|invoice|order|transaksi|kwitansi|bukti|pembayaran|selamat\s+datang|welcome|terima\s*kasih|thank|jl\.?|jalan|ruko|blok|rt\b|rw\b|kel\.?|kec\.?|kota|kab\.?|provinsi|indonesia|npwp|telp|telepon|phone|fax|www\.|http|email|instagram|whatsapp|kasir|cashier|tanggal|tgl|waktu|jam|table|meja|antrian|queue|pelanggan|customer|member|poin|point|no\.?\s*(struk|nota|trx|transaksi|order|bon|receipt)|npwp|shift|pos\b|terminal|mid\s*transaksi|pembeli|operator)/i;

const CONTINUATION_NAME =
  /\b(\d+\s*(ml|l|gr|g|kg|oz|pcs|sachet|btl|botol|pack|pak|dus|box|liter)\b|^(isi|ukuran|varian|warna)\b)/i;

const PAYMENT_PATTERNS = [
  { label: "QRIS", re: /\b(qris|qr\s*code|scan\s*(to|untuk)\s*bayar|bayar\s*dengan\s*qr)\b/i },
  { label: "Debit", re: /\b(debit|kartu\s*debit|debit\s*card)\b/i },
  { label: "Credit", re: /\b(kredit|credit|kartu\s*kredit|credit\s*card)\b/i },
  {
    label: "E-Wallet",
    re: /\b(gopay|go-pay|ovo|dana|shopeepay|shopee\s*pay|linkaja|link\s*aja|isaku|doku|e-?wallet|dompet\s*digital)\b/i,
  },
  { label: "Cash", re: /\b(tunai|cash)\b/i },
  {
    label: "Transfer",
    re: /\b(transfer|virtual\s*account|mobile\s*banking|internet\s*banking|flazz|e-?money|emoney|tapcash|brizzi)\b/i,
  },
];

function isValidDateParts(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

function toDateKeyParts(year, month, day) {
  if (!isValidDateParts(year, month, day)) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function expandYear(value) {
  const numeric = Number(value);
  if (String(value).length === 2) return numeric >= 80 ? 1900 + numeric : 2000 + numeric;
  return numeric;
}

function extractDatesFromLine(line) {
  const found = [];

  // ISO YYYY-MM-DD
  for (const match of line.matchAll(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g)) {
    const key = toDateKeyParts(Number(match[1]), Number(match[2]), Number(match[3]));
    if (key) found.push({ key, raw: match[0], index: match.index });
  }

  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY (also tolerates YYYY/MM/DD handled above)
  for (const match of line.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/g)) {
    const first = Number(match[1]);
    const second = Number(match[2]);
    const year = expandYear(match[3]);
    let day = first;
    let month = second;
    if (first > 12 && second <= 12) {
      day = first;
      month = second;
    } else if (second > 12 && first <= 12) {
      month = first;
      day = second;
    }
    const key = toDateKeyParts(year, month, day);
    if (key) found.push({ key, raw: match[0], index: match.index });
  }

  // 26 Des 2026 / 26 December 2026
  for (const match of line.matchAll(
    /\b(\d{1,2})[\s.-]+([A-Za-z]{3,9})[\s.,-]+(\d{2,4})\b/g
  )) {
    const month = monthNumber(match[2]);
    const year = expandYear(match[3]);
    const key = toDateKeyParts(year, month, Number(match[1]));
    if (key) found.push({ key, raw: match[0], index: match.index });
  }

  // December 26, 2026 / Dec 26 2026
  for (const match of line.matchAll(
    /\b([A-Za-z]{3,9})[\s.-]+(\d{1,2})[\s.,-]+(\d{2,4})\b/g
  )) {
    const month = monthNumber(match[1]);
    const year = expandYear(match[3]);
    const key = toDateKeyParts(year, month, Number(match[2]));
    if (key) found.push({ key, raw: match[0], index: match.index });
  }

  return found;
}

function findTransactionDate(lines, todayKey) {
  const candidates = [];
  lines.forEach((line, lineIndex) => {
    const hits = extractDatesFromLine(line);
    if (!hits.length) return;
    const labeled = /\b(tanggal|tgl|date|waktu|time|trx|transaksi|struk|nota|bon|receipt|invoice)\b/i.test(
      line
    );
    for (const hit of hits) {
      let score = (labeled ? 10 : 0) - lineIndex * 0.15;
      if (hit.key > todayKey) score -= 6;
      if (hit.key < "2000-01-01") score -= 10;
      candidates.push({ ...hit, score });
    }
  });
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score || a.index - b.index);
  return candidates[0].key;
}

function findTransactionTime(lines) {
  const candidates = [];
  lines.forEach((line, lineIndex) => {
    const labeled = /\b(waktu|time|pukul|jam|tanggal|tgl|date)\b/i.test(line);
    for (const match of line.matchAll(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:[:.]([0-5]\d))?\b/g)) {
      // Require a colon, or a dot only on a labeled / date line.
      if (match[0].includes(".") && !labeled) continue;
      const hour = Number(match[1]);
      const minute = Number(match[2]);
      if (hour > 23 || minute > 59) continue;
      // Skip date-like "26.12" unless clearly labeled as time.
      if (!labeled && match[0].includes(".") && Number(match[1]) > 23) continue;
      candidates.push({
        time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
        score: (labeled ? 10 : 0) - lineIndex * 0.2,
      });
    }
  });
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].time;
}

function cleanCode(value) {
  return String(value ?? "")
    .trim()
    .replace(/^[:#\-\s]+/, "")
    .replace(/[.,;:]+$/, "")
    .toUpperCase();
}

function looksLikeCode(value) {
  if (!value) return false;
  if (value.length < 3 || value.length > 36) return false;
  if (!/\d/.test(value)) return false;
  if (!/^[A-Z0-9][A-Z0-9\-/._]*$/.test(value)) return false;
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(value)) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) return false;
  if (/^(\d{1,3}\.){2,}\d{1,3}$/.test(value)) return false; // formatted price
  if (/^\d{1,3}(,\d{3})+$/.test(value)) return false; // formatted price
  if (/^(19|20)\d{2}$/.test(value)) return false;
  return true;
}

function findReceiptNumber(lines) {
  const labeledPatterns = [
    /\b(?:NO\.?\s*)?(?:STRUK|STRUCK|RECEIPT|NOTA|BON|INVOICE|INV|TRX|TRANSAKSI|TRANSACTION|ORDER|PESANAN|REF(?:ERENCE)?|KODE|CODE|ID)\s*(?:NO\.?|NOMOR|NUMBER|ID|#)?\s*[:#.\-]?\s*([A-Z0-9][A-Z0-9\-/._]{2,})/i,
    /\b(?:NO\.?|NOMOR|NUMBER)\s*[:.#\-]?\s*(?:STRUK|NOTA|TRX|TRANSAKSI|ORDER|BON|RECEIPT|INVOICE)?\s*[:#.\-]?\s*([A-Z0-9][A-Z0-9\-/._]{2,})/i,
    /(?:^|\s)#\s*([A-Z0-9][A-Z0-9\-/._]{2,})/i,
  ];

  for (const line of lines) {
    const upper = line.toUpperCase();
    if (!/\b(NO|NOMOR|NUMBER|STRUK|RECEIPT|NOTA|BON|INVOICE|INV|TRX|TRANSAKSI|ORDER|REF|KODE|CODE|ID)\b|#/.test(upper)) {
      continue;
    }
    for (const pattern of labeledPatterns) {
      const match = upper.match(pattern);
      if (!match) continue;
      const code = cleanCode(match[1]);
      if (looksLikeCode(code)) return code;
    }
  }

  // Standalone prefixed codes such as TRX-123456 or INV/2026/001.
  for (const line of lines) {
    const upper = line.toUpperCase();
    const match = upper.match(/\b((?:TRX|INV|ORD|POS|REC|RCP|NOTA)[-\/]?[A-Z0-9]{3,})\b/);
    if (match) {
      const code = cleanCode(match[1]);
      if (looksLikeCode(code)) return code;
    }
  }
  return null;
}

function cleanMerchant(value) {
  const raw = String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/^[\s*#\-~=]+|[\s*#\-~=:]+$/g, "")
    .trim();
  if (!raw) return null;
  const title = toTitleCase(raw);
  return title.length > 100 ? title.slice(0, 100).trim() : title;
}

function findMerchant(lines) {
  const headerLines = lines.slice(0, 16).filter(Boolean);
  let fallback = null;

  for (const rawLine of headerLines) {
    const line = rawLine.replace(/\s+/g, " ").trim();
    if (!line || line.length < 2) continue;
    if (/^[\W_]+$/.test(line)) continue;
    if (!/[A-Za-z]{2,}/.test(line)) continue;
    if (MERCHANT_NOISE.test(line)) continue;
    if (extractDatesFromLine(line).length) continue;
    if (/\b(?:rp|idr)\s*\d/i.test(line)) continue;
    if (/\b\d{6,}\b/.test(line)) continue;
    if (/\b(?:total|bayar|kembali|tunai|qris|debit|kredit)\b/i.test(line)) continue;
    // Lines that are mostly item-like (e.g. "2 x 5.000") are not merchants.
    if (/^\d/.test(line) && !/^\d+\s*[A-Za-z]{2,}/.test(line)) continue;

    const cleaned = cleanMerchant(line);
    if (!cleaned) continue;

    if (KNOWN_MERCHANTS.test(line)) return cleaned;
    if (!fallback) fallback = cleaned;
  }
  return fallback;
}

function normalizeItemName(value) {
  let name = String(value ?? "")
    .replace(/^[\s*#\-~=]+|[\s*#\-~=:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!name) return "";
  name = toTitleCase(name);
  name = name.replace(/\b(\d+(?:[.,]\d+)?)\s*(ml|l|gr|g|kg|oz|pcs|btl)\b/gi, (_, num, unit) => {
    return `${num}${unit.toUpperCase()}`;
  });
  return name.slice(0, 120).trim();
}

function isNonItemLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (/^[-=_*~.#:\s|+]+$/.test(trimmed)) return true;
  if (SUMMARY_LABEL.subtotal.test(trimmed)) return true;
  if (SUMMARY_LABEL.discount.test(trimmed)) return true;
  if (SUMMARY_LABEL.tax.test(trimmed)) return true;
  if (SUMMARY_LABEL.service.test(trimmed)) return true;
  if (SUMMARY_LABEL.total.test(trimmed)) return true;
  if (NON_ITEM_LINE.test(trimmed)) return true;
  if (extractDatesFromLine(trimmed).length) return true;
  if (/\b\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\b/.test(trimmed) && /\b(waktu|time|jam|pukul)\b/i.test(trimmed)) {
    return true;
  }
  return false;
}

function isQtyToken(raw, value) {
  const cleaned = String(raw ?? "").trim().replace(/^rp\.?\s*/i, "");
  if (/^(rp|idr)/i.test(cleaned)) return false;
  if (!Number.isFinite(value) || value <= 0 || value > 200) return false;
  if (cleaned.includes(".") || cleaned.includes(",")) {
    return value < 100 && cleaned.length <= 5;
  }
  return cleaned.length <= 3 && Number.isInteger(value);
}

const TRAILING_AMOUNT_RE =
  /(?:^|\s)((?:rp\.?\s*)?\(?-?\d[\d.,]*\d\)?(?:\s*,-)?|(?:rp\.?\s*)?\(?-?\d\)?(?:\s*,-)?)\s*$/i;

function popTrailingAmounts(line) {
  let working = line.trim();
  const tokens = [];
  while (tokens.length < 4) {
    const match = working.match(TRAILING_AMOUNT_RE);
    if (!match) break;
    const raw = match[1].trim();
    if (/[%]$/.test(raw) || /^rp\.?$/i.test(raw)) break;
    if (/\d\s*%$/.test(working.slice(0, working.length))) break;
    const value = parseCurrencyAmount(raw);
    if (value === null) break;
    tokens.unshift({ raw, value });
    working = working.slice(0, match.index).trimEnd();
    if (!working) break;
  }
  return { name: working.trim(), tokens };
}

function makeItem({ name, quantity, unitPrice, totalPrice, uncertain = false }) {
  let qty = quantity === null || quantity === undefined ? null : Number(quantity);
  let unit = unitPrice === null || unitPrice === undefined ? null : roundMoney(unitPrice);
  let total = totalPrice === null || totalPrice === undefined ? null : roundMoney(totalPrice);

  if (total === null && qty !== null && unit !== null) total = roundMoney(qty * unit);
  if (unit === null && qty !== null && total !== null && qty > 0) {
    unit = roundMoney(total / qty);
    uncertain = true;
  }
  if (qty === null && unit !== null && total !== null && unit > 0) {
    const ratio = total / unit;
    if (Number.isInteger(ratio) && ratio >= 1) qty = ratio;
    else {
      qty = 1;
      uncertain = true;
    }
  }
  if (qty === null) qty = 1;

  if (qty !== null && unit !== null && total !== null) {
    if (Math.abs(total - roundMoney(qty * unit)) > 1) uncertain = true;
  }

  return {
    name: normalizeItemName(name),
    quantity: qty,
    unit_price: unit,
    total_price: total,
    uncertain,
  };
}

function interpretTrailingTokens(name, tokens, baseUncertain = false) {
  const values = tokens.map((token) => token.value);
  if (!name || !/[A-Za-z]{2,}/.test(name) || values.length === 0) return null;

  if (values.length === 1) {
    const total = values[0];
    return makeItem({
      name,
      quantity: 1,
      unitPrice: total,
      totalPrice: total,
      uncertain: baseUncertain,
    });
  }

  if (values.length === 2) {
    const first = tokens[0];
    const a = first.value;
    const b = values[1];

    if (isQtyToken(first.raw, a) && b >= a * 50) {
      const unit = roundMoney(b / a);
      return makeItem({
        name,
        quantity: a,
        unitPrice: unit,
        totalPrice: b,
        uncertain: baseUncertain || Math.abs(roundMoney(a * unit) - b) > 1,
      });
    }

    // "Harga satuan, total" with an integer quantity, e.g. 2 x 12.000 = 24.000.
    if (a > 0 && b >= a && Number.isInteger(b / a) && b / a >= 2 && b / a <= 99) {
      return makeItem({
        name,
        quantity: b / a,
        unitPrice: a,
        totalPrice: b,
        uncertain: baseUncertain,
      });
    }

    // Two prices on a line without a clear quantity: treat as quantity 1 and
    // mark uncertain so the user reviews it.
    return makeItem({
      name,
      quantity: 1,
      unitPrice: b,
      totalPrice: b,
      uncertain: true,
    });
  }

  // Three or more trailing numbers: use the last three as qty, unit, total.
  const qtyToken = tokens[tokens.length - 3];
  const unitToken = tokens[tokens.length - 2];
  const totalToken = tokens[tokens.length - 1];
  if (!isQtyToken(qtyToken.raw, qtyToken.value)) {
    // Maybe the final two are unit + total, with qty 1.
    return makeItem({
      name,
      quantity: 1,
      unitPrice: unitToken.value,
      totalPrice: totalToken.value,
      uncertain: true,
    });
  }
  return makeItem({
    name,
    quantity: qtyToken.value,
    unitPrice: unitToken.value,
    totalPrice: totalToken.value,
    uncertain:
      baseUncertain ||
      Math.abs(roundMoney(qtyToken.value * unitToken.value) - totalToken.value) > 1,
  });
}

function parseItemLines(lines) {
  const items = [];
  let pendingName = "";

  const pushItem = (item) => {
    if (!item || !item.name) return;
    if (item.total_price === 0 && item.unit_price === 0) return;
    items.push(item);
  };

  lines.slice(0, MAX_ITEM_LINES).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (/^[-=_*~.#:\s|+]+$/.test(line)) return;

    // Explicit "2 x 5.000 10.000" continuation using the previous item name.
    const continuationX = line.match(
      /^(?<qty>\d{1,3}(?:[.,]\d{1,2})?)\s*[xX@]\s*(?:rp\.?\s*)?(?<unit>\d[\d.,]*\d|\d)\s*(?:=|[-])?\s*(?:rp\.?\s*)?(?<total>\d[\d.,]*\d|\d)?\s*$/i
    );
    if (continuationX && pendingName) {
      const qty = parseCurrencyAmount(continuationX.groups.qty);
      const unit = parseCurrencyAmount(continuationX.groups.unit);
      const total = continuationX.groups.total
        ? parseCurrencyAmount(continuationX.groups.total)
        : null;
      if (qty !== null && unit !== null) {
        pushItem(
          makeItem({
            name: pendingName,
            quantity: qty,
            unitPrice: unit,
            totalPrice: total ?? roundMoney(qty * unit),
            uncertain: total === null,
          })
        );
        pendingName = "";
        return;
      }
    }

    if (isNonItemLine(line)) {
      pendingName = "";
      return;
    }

    // "2 x 5.000 10.000 Air Mineral" / "Air Mineral 2 x 5.000 10.000"
    const xWithName = line.match(
      /^(?<name>.*?[A-Za-z].*?)\s+(?<qty>\d{1,3}(?:[.,]\d{1,2})?)\s*[xX@]\s*(?:rp\.?\s*)?(?<unit>\d[\d.,]*\d|\d)\s*(?:=|[-])?\s*(?:rp\.?\s*)?(?<total>\d[\d.,]*\d|\d)?\s*$/i
    );
    if (xWithName) {
      const qty = parseCurrencyAmount(xWithName.groups.qty);
      const unit = parseCurrencyAmount(xWithName.groups.unit);
      const total = xWithName.groups.total
        ? parseCurrencyAmount(xWithName.groups.total)
        : null;
      if (qty !== null && unit !== null) {
        pushItem(
          makeItem({
            name: xWithName.groups.name,
            quantity: qty,
            unitPrice: unit,
            totalPrice: total ?? roundMoney(qty * unit),
            uncertain: total === null,
          })
        );
        pendingName = "";
        return;
      }
    }

    // Strip numbered item prefixes and barcode-like SKU prefixes.
    let working = line
      .replace(/^\d{1,3}[.)]\s+(?=[A-Za-z])/, "")
      .replace(/^\d{8,14}\s+(?=[A-Za-z])/, "");

    // Leading quantity restaurant style: "2 Nasi Goreng 50.000"
    const leadingQty = working.match(
      /^(?<qty>\d{1,2})\s+(?<rest>[A-Za-z][A-Za-z0-9 .,'&()\/+\-]*\s+(?:rp\.?\s*)?\d[\d.,]*)$/i
    );
    if (leadingQty) {
      const qty = Number(leadingQty.groups.qty);
      if (qty > 0) {
        const popped = popTrailingAmounts(leadingQty.groups.rest);
        const item = interpretTrailingTokens(popped.name, popped.tokens, false);
        if (item) {
          item.quantity = qty;
          if (popped.tokens.length === 1) {
            item.total_price = popped.tokens[0].value;
            item.unit_price = roundMoney(item.total_price / qty);
            item.uncertain = Math.abs(roundMoney(qty * item.unit_price) - item.total_price) > 1;
          } else if (popped.tokens.length >= 2) {
            const unit = popped.tokens[popped.tokens.length - 2].value;
            const total = popped.tokens[popped.tokens.length - 1].value;
            item.unit_price = unit;
            item.total_price = total;
            item.uncertain = Math.abs(roundMoney(qty * unit) - total) > 1;
          }
          pushItem(item);
          pendingName = "";
          return;
        }
      }
    }

    const { name, tokens } = popTrailingAmounts(working);
    if (tokens.length > 0) {
      const hasLetters = /[A-Za-z]{2,}/.test(name);
      let baseName = name;
      if (!hasLetters && pendingName) {
        baseName = pendingName;
      }
      const item = interpretTrailingTokens(baseName, tokens, !hasLetters && Boolean(pendingName));
      if (item) {
        pushItem(item);
        pendingName = "";
        return;
      }
    }

    // A name-only line: remember it for a qty/price continuation line.
    if (/[A-Za-z]{2,}/.test(working) && working.length <= 90) {
      const cleaned = normalizeItemName(working);
      if (!cleaned) return;
      if (!pendingName) {
        pendingName = cleaned;
      } else if (CONTINUATION_NAME.test(cleaned) || cleaned.length <= 14) {
        pendingName = `${pendingName} ${cleaned}`.slice(0, 100);
      } else {
        pendingName = cleaned;
      }
    }
  });

  return items;
}

function extractSummary(lines) {
  let subtotal = null;
  let total = null;
  let totalPriority = -1;
  let tax = null;
  let serviceCharge = null;
  let discountTotalOverride = null;
  let discountSum = 0;
  let discountFound = false;
  let paymentMethod = null;

  for (const line of lines) {
    const amount = lastAmount(line);
    const isSubtotal = SUMMARY_LABEL.subtotal.test(line);
    const isDiscount = !isSubtotal && SUMMARY_LABEL.discount.test(line);
    const isTax = SUMMARY_LABEL.tax.test(line);
    const isService = SUMMARY_LABEL.service.test(line);
    const isTotal =
      !isSubtotal &&
      !isDiscount &&
      !isService &&
      !isTax &&
      !TOTAL_EXCLUSION.test(line) &&
      SUMMARY_LABEL.total.test(line);

    if (isSubtotal) {
      if (amount !== null && amount >= 0) subtotal = amount;
      continue;
    }

    if (isDiscount) {
      if (amount !== null) {
        const value = Math.abs(amount);
        discountFound = true;
        if (/\b(total\s+(diskon|discount|potongan|hemat)|anda\s+hemat|total\s+hemat)\b/i.test(line)) {
          discountTotalOverride = value;
        } else {
          discountSum += value;
        }
      }
      continue;
    }

    if (isTax) {
      if (amount !== null && amount >= 0) {
        // Skip "DPP" lines and tax-inclusive notes without a numeric value.
        if (!/\bdpp\b/i.test(line)) tax = (tax ?? 0) + amount;
      }
      continue;
    }

    if (isService) {
      if (amount !== null && amount >= 0) serviceCharge = (serviceCharge ?? 0) + amount;
      continue;
    }

    if (isTotal) {
      if (amount !== null && amount >= 0) {
        let priority = 1;
        if (/\b(grand\s*total|total\s+(bayar|pembayaran|belanja|tagihan|akhir|keseluruhan|transaksi)|jumlah\s+(bayar|pembayaran|tagihan))\b/i.test(line)) {
          priority = 2;
        }
        if (/\b(grand\s*total|total\s+(bayar|pembayaran)|jumlah\s+bayar)\b/i.test(line)) priority = 3;
        if (priority >= totalPriority) {
          total = amount;
          totalPriority = priority;
        }
      }
    }

    if (!paymentMethod) {
      for (const pattern of PAYMENT_PATTERNS) {
        if (pattern.re.test(line)) {
          paymentMethod = pattern.label;
          break;
        }
      }
    }
  }

  // Payment methods sometimes appear on lines that also matched a summary
  // label; run a dedicated pass if nothing was found yet.
  if (!paymentMethod) {
    for (const line of lines) {
      for (const pattern of PAYMENT_PATTERNS) {
        if (pattern.re.test(line)) {
          paymentMethod = pattern.label;
          break;
        }
      }
      if (paymentMethod) break;
    }
  }

  const discount = discountFound
    ? roundMoney(discountTotalOverride !== null ? discountTotalOverride : discountSum)
    : null;

  return {
    subtotal: subtotal === null ? null : roundMoney(subtotal),
    discount: discount === null ? null : Math.abs(discount),
    tax: tax === null ? null : roundMoney(Math.abs(tax)),
    service_charge: serviceCharge === null ? null : roundMoney(Math.abs(serviceCharge)),
    total: total === null ? null : roundMoney(total),
    payment_method: paymentMethod,
  };
}

function inferCategory(merchant, items) {
  const merchantText = String(merchant ?? "").toLowerCase();
  const itemText = items
    .map((item) => item.name)
    .join(" ")
    .toLowerCase();
  const all = `${merchantText} ${itemText}`;

  const pick = (id, certain) => {
    const category = TRANSACTION_CATEGORIES[id] || TRANSACTION_CATEGORIES.lainnya;
    return { id: category === TRANSACTION_CATEGORIES.lainnya ? "lainnya" : id, label: category.label, certain };
  };

  if (/\b(apotek|pharmacy|klinik|clinic|rumah\s*sakit|hospital|dokter|dental|gigi|guardian|watsons|kimia\s*farma|lab\b|vitamin|obat)\b/.test(merchantText)) {
    return pick("kesehatan", true);
  }
  if (/\b(pertamina|spbu|parkir|grab|gojek|bluebird|taksi|taxi|kereta|krl|mrt|lrt|transjakarta|bus|bensin|bbm|tol\b)\b/.test(merchantText)) {
    return pick("transport", true);
  }
  if (/\b(gramedia|toko\s*buku|kampus|universitas|sekolah|kursus|fotokopi|print|stationery|atk)\b/.test(merchantText)) {
    return pick("pendidikan", true);
  }
  if (/\b(pln|telkom|indihome|pdam|listrik|internet|wifi|paket\s*data|pulsa)\b/.test(merchantText)) {
    return pick("tagihan", true);
  }
  if (/\b(cinema|xxi|cgv|bioskop|karaoke|game|hiburan|tiket|ticket)\b/.test(merchantText)) {
    return pick("hiburan", true);
  }
  if (/\b(indomaret|alfamart|alfamidi|superindo|hypermart|transmart|carrefour|ranch\s*market|farmers\s*market|lottemart|hero|yogya|griya|minimarket|supermarket|hypermarket|swalayan|toko|mart|grosir|sembako)\b/.test(merchantText)) {
    return pick("belanja", true);
  }
  if (/\b(starbucks|kfc|mcd|mcdonald|burger\s*king|pizza\s*hut|warung|rumah\s*makan|\brm\b|depot|kopi|cafe|coffee|resto|restoran|restaurant|bakery|donat|sushi|ramen|gacoan|hokben|solaria|chatime|mixue|janji\s*jiwa|kenangan|bakso|mie|ayam|geprek|nasi|sate|soto|dimsum|boba|es\s*teh)\b/.test(merchantText)) {
    return pick("makan", true);
  }
  if (/\b(nasi|bakso|mie|ayam|geprek|sate|soto|dimsum|kopi|susu|teh|boba|roti|kue|donat|pizza|burger|ramen|sushi|snack|makanan|minuman|es\s|latte|americano|cappuccino)\b/.test(itemText)) {
    return pick("makan", false);
  }
  if (/\b(sabun|shampo|sampo|pasta\s*gigi|detergen|tisu|beras|minyak|gula|telur|air\s*mineral|roti|susu|mi\s*instan|indomie)\b/.test(itemText)) {
    return pick("belanja", false);
  }
  return pick("lainnya", false);
}

export function parseReceipt(inputText, { confidence = null } = {}) {
  const text = normalizeText(inputText);
  const lines = text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const todayKey = new Date().toISOString().slice(0, 10);
  const merchant = findMerchant(lines);
  const transactionDate = findTransactionDate(lines, todayKey);
  const transactionTime = findTransactionTime(lines);
  const receiptNumber = findReceiptNumber(lines);
  const summary = extractSummary(lines);
  const items = parseItemLines(lines);
  const category = inferCategory(merchant, items);
  const currency = /(?:\brp\.?\s*|\bidr\b|\brupiah\b)/i.test(text) ? "IDR" : null;

  const draft = {
    merchant,
    transaction_date: transactionDate,
    transaction_time: transactionTime,
    receipt_number: receiptNumber,
    items,
    subtotal: summary.subtotal,
    discount: summary.discount,
    tax: summary.tax,
    service_charge: summary.service_charge,
    total: summary.total,
    payment_method: summary.payment_method,
    category_id: category.id,
    category: category.label,
    type: "expense",
    currency,
  };

  const totals = calculateReceiptTotals(draft);
  const uncertain = new Set();
  if (!merchant) uncertain.add("merchant");
  if (!transactionDate) uncertain.add("transaction_date");
  if (draft.total === null) uncertain.add("total");
  if (!items.length) uncertain.add("items");
  if (!category.certain) uncertain.add("category");

  for (const check of totals.itemChecks) {
    if (check.status === "mismatch" || check.status === "incomplete") {
      draft.items[check.index].uncertain = true;
      uncertain.add("items");
    }
  }
  if (draft.items.some((item) => item.uncertain)) uncertain.add("items");
  if (confidence !== null && confidence !== undefined && confidence < 72) {
    uncertain.add("merchant");
    if (draft.transaction_date) uncertain.add("transaction_date");
    if (draft.total !== null) uncertain.add("total");
    if (items.length) uncertain.add("items");
  }
  if (totals.totalDiff !== null && Math.abs(totals.totalDiff) > 1) uncertain.add("total");
  if (totals.subtotalDiff !== null && Math.abs(totals.subtotalDiff) > 1) uncertain.add("subtotal");

  draft.uncertain_fields = [...uncertain];
  draft.ocr_confidence = confidence === null || confidence === undefined ? null : roundMoney(confidence);
  draft.parser_version = "1.0";

  return draft;
}
