/**
 * Receipt validation. Core identity/amount problems block saving; arithmetic
 * inconsistencies are warnings because receipts can include rounding,
 * deposits, vouchers, or other adjustments the user needs to review.
 */

import { TRANSACTION_CATEGORIES } from "../../finance-data.js";
import { roundMoney } from "../utils/normalize-receipt.js";
import { calculateReceiptTotals, normalizeItem } from "../utils/calculate-receipt-total.js";

function toNullableNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function localTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function normalizeReceiptDraft(input = {}) {
  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items = rawItems
    .map((item, index) => {
      const normalized = normalizeItem(item, index);
      return {
        name: normalized.name,
        quantity: normalized.quantity,
        unit_price: normalized.unit_price === null ? null : roundMoney(normalized.unit_price),
        total_price: normalized.total_price === null ? null : roundMoney(normalized.total_price),
        uncertain: Boolean(normalized.uncertain),
      };
    })
    .filter(Boolean);

  const categoryId = TRANSACTION_CATEGORIES[input.category_id]
    ? input.category_id
    : "lainnya";
  const category = TRANSACTION_CATEGORIES[categoryId];
  const subtotal = toNullableNumber(input.subtotal);
  const discount = toNullableNumber(input.discount);
  const tax = toNullableNumber(input.tax);
  const serviceCharge = toNullableNumber(input.service_charge);
  const total = toNullableNumber(input.total);

  return {
    merchant: String(input.merchant ?? "").trim() || null,
    transaction_date: String(input.transaction_date ?? "").trim() || null,
    transaction_time: String(input.transaction_time ?? "").trim() || null,
    receipt_number: String(input.receipt_number ?? "").trim().toUpperCase() || null,
    items,
    subtotal: subtotal === null ? null : roundMoney(subtotal),
    discount: discount === null ? null : Math.abs(roundMoney(discount)),
    tax: tax === null ? null : Math.abs(roundMoney(tax)),
    service_charge: serviceCharge === null ? null : Math.abs(roundMoney(serviceCharge)),
    total: total === null ? null : roundMoney(Math.abs(total)),
    payment_method: String(input.payment_method ?? "").trim() || null,
    category_id: categoryId,
    category: category.label,
    category_icon: category.icon,
    category_tile: category.tile,
    type: "expense",
    currency: String(input.currency ?? "").trim().toUpperCase() || "IDR",
    uncertain_fields: Array.isArray(input.uncertain_fields) ? input.uncertain_fields : [],
  };
}

export function validateReceiptDraft(input = {}, { todayKey = localTodayKey() } = {}) {
  const errors = {};
  const warnings = [];

  const merchant = String(input.merchant ?? "").trim();
  if (merchant.length < 2) errors.merchant = "Nama merchant wajib diisi (minimal 2 karakter).";
  if (merchant.length > 100) errors.merchant = "Nama merchant maksimal 100 karakter.";

  const date = String(input.transaction_date ?? "").trim();
  if (!date) {
    errors.transaction_date = "Tanggal transaksi wajib diisi.";
  } else if (!isValidDateKey(date)) {
    errors.transaction_date = "Format tanggal transaksi tidak valid.";
  } else if (date > todayKey) {
    errors.transaction_date = "Tanggal transaksi tidak boleh di masa depan.";
  }

  const time = String(input.transaction_time ?? "").trim();
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    errors.transaction_time = "Format waktu harus HH:MM.";
  }

  const receiptNumber = String(input.receipt_number ?? "").trim();
  if (receiptNumber.length > 60) errors.receipt_number = "Nomor struk maksimal 60 karakter.";

  const categoryId = String(input.category_id ?? "");
  if (!TRANSACTION_CATEGORIES[categoryId] || categoryId === "pemasukan") {
    errors.category_id = "Pilih kategori pengeluaran.";
  }

  const currency = String(input.currency ?? "IDR").trim().toUpperCase() || "IDR";
  if (currency !== "IDR") errors.currency = "Mata uang yang didukung hanya IDR.";

  const paymentMethod = String(input.payment_method ?? "").trim();
  if (paymentMethod.length > 60) errors.payment_method = "Metode pembayaran maksimal 60 karakter.";

  const money = (field, label, { required = false, allowZero = true } = {}) => {
    const raw = input[field];
    if (raw === null || raw === undefined || raw === "") {
      if (required) errors[field] = `${label} wajib diisi.`;
      return null;
    }
    const value = toNullableNumber(raw);
    if (value === null) {
      errors[field] = `${label} harus berupa angka.`;
      return null;
    }
    if (value < 0) {
      errors[field] = `${label} tidak boleh negatif.`;
      return value;
    }
    if (!allowZero && value === 0) {
      errors[field] = `${label} harus lebih dari Rp0.`;
    }
    return value;
  };

  const subtotal = money("subtotal", "Subtotal");
  const discount = money("discount", "Diskon");
  const tax = money("tax", "Pajak");
  const serviceCharge = money("service_charge", "Biaya layanan");
  const total = money("total", "Total pembayaran", { required: true, allowZero: false });

  const rawItems = Array.isArray(input.items) ? input.items : [];
  const items = rawItems.map((item, index) => {
    const prefix = `items.${index}`;
    const name = String(item?.name ?? "").trim();
    if (name.length < 1) errors[`${prefix}.name`] = "Nama item wajib diisi.";
    if (name.length > 120) errors[`${prefix}.name`] = "Nama item maksimal 120 karakter.";

    const qtyRaw = item?.quantity;
    const qty = toNullableNumber(qtyRaw);
    if (qty === null) {
      errors[`${prefix}.quantity`] = "Jumlah item wajib diisi.";
    } else if (qty <= 0) {
      errors[`${prefix}.quantity`] = "Jumlah item harus lebih dari 0.";
    } else if (qty > 100000) {
      errors[`${prefix}.quantity`] = "Jumlah item terlalu besar.";
    }

    const unitPrice = toNullableNumber(item?.unit_price);
    if (unitPrice === null) {
      errors[`${prefix}.unit_price`] = "Harga satuan wajib diisi.";
    } else if (unitPrice < 0) {
      errors[`${prefix}.unit_price`] = "Harga satuan tidak boleh negatif.";
    }

    let totalPrice = toNullableNumber(item?.total_price);
    if (totalPrice === null && qty !== null && unitPrice !== null) {
      totalPrice = roundMoney(qty * unitPrice);
    }
    if (totalPrice === null) {
      errors[`${prefix}.total_price`] = "Total harga item wajib diisi.";
    } else if (totalPrice < 0) {
      errors[`${prefix}.total_price`] = "Total harga item tidak boleh negatif.";
    }

    return {
      name,
      quantity: qty,
      unit_price: unitPrice,
      total_price: totalPrice,
      uncertain: Boolean(item?.uncertain),
    };
  });

  const basicValid = Object.keys(errors).length === 0;
  let totals = null;

  if (basicValid) {
    totals = calculateReceiptTotals({
      items,
      subtotal,
      discount: discount ?? 0,
      tax: tax ?? 0,
      service_charge: serviceCharge ?? 0,
      total,
    });

    if (!items.length) {
      warnings.push({
        code: "NO_ITEMS",
        field: "items",
        message: "Rincian item belum terbaca. Periksa kembali struk atau tambahkan item manual.",
      });
    }

    for (const check of totals.itemChecks) {
      if (check.status === "mismatch") {
        const item = items[check.index];
        warnings.push({
          code: "ITEM_TOTAL_MISMATCH",
          field: `items.${check.index}.total_price`,
          item_index: check.index,
          expected: check.expected,
          actual: item.total_price,
          diff: check.diff,
          message: `${item.name || `Item ${check.index + 1}`}: ${item.quantity} × Rp${Number(
            item.unit_price
          ).toLocaleString("id-ID")} = Rp${Number(check.expected).toLocaleString("id-ID")}, tetapi total item Rp${Number(
            item.total_price
          ).toLocaleString("id-ID")}.`,
        });
      }
    }

    if (subtotal !== null && items.length && subtotal !== null && totals.subtotalDiff !== null) {
      if (Math.abs(totals.subtotalDiff) > 1) {
        warnings.push({
          code: "SUBTOTAL_MISMATCH",
          field: "subtotal",
          expected: totals.itemsTotal,
          actual: subtotal,
          diff: totals.subtotalDiff,
          message: `Jumlah total item Rp${Number(totals.itemsTotal).toLocaleString(
            "id-ID"
          )} berbeda dengan subtotal Rp${Number(subtotal).toLocaleString("id-ID")}.`,
        });
      }
    }

    if (totals.totalDiff !== null && Math.abs(totals.totalDiff) > 1) {
      warnings.push({
        code: "TOTAL_MISMATCH",
        field: "total",
        expected: totals.expectedTotal,
        actual: total,
        diff: totals.totalDiff,
        message: `Perhitungan subtotal − diskon + pajak + biaya layanan = Rp${Number(
          totals.expectedTotal
        ).toLocaleString("id-ID")}, berbeda dengan total Rp${Number(total).toLocaleString(
          "id-ID"
        )}. Total yang kamu konfirmasi tetap akan disimpan.`,
      });
    }

    if (subtotal !== null && items.length === 0) {
      // No arithmetic check is possible without items; already flagged above.
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
    totals,
  };
}
