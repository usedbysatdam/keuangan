/**
 * Conversion helpers between OCR draft JSON and the editable review form.
 * Form values use strings so inputs stay controlled while typing; validation
 * converts them back to numbers and never silently invents missing values.
 */

function toInputValue(value) {
  if (value === null || value === undefined) return "";
  return String(value);
}

let itemKeySeed = 0;

function nextItemKey(prefix = "item") {
  itemKeySeed += 1;
  return `${prefix}-${itemKeySeed}`;
}

export function receiptDraftToForm(draft = {}) {
  return {
    merchant: toInputValue(draft.merchant),
    transaction_date: toInputValue(draft.transaction_date),
    transaction_time: toInputValue(draft.transaction_time),
    receipt_number: toInputValue(draft.receipt_number),
    category_id: draft.category_id || "lainnya",
    payment_method: toInputValue(draft.payment_method),
    items: (Array.isArray(draft.items) ? draft.items : []).map((item) => ({
      key: nextItemKey("ocr"),
      name: toInputValue(item?.name),
      quantity: toInputValue(item?.quantity ?? 1),
      unit_price: toInputValue(item?.unit_price),
      total_price: toInputValue(item?.total_price),
      uncertain: Boolean(item?.uncertain),
    })),
    subtotal: toInputValue(draft.subtotal),
    discount: toInputValue(draft.discount),
    tax: toInputValue(draft.tax),
    service_charge: toInputValue(draft.service_charge),
    total: toInputValue(draft.total),
    currency: draft.currency || "IDR",
  };
}

function toNumberOrNull(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text === "") return null;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : null;
}

export function buildReceiptPayload(form = {}) {
  return {
    merchant: String(form.merchant ?? "").trim() || null,
    transaction_date: String(form.transaction_date ?? "").trim() || null,
    transaction_time: String(form.transaction_time ?? "").trim() || null,
    receipt_number: String(form.receipt_number ?? "").trim().toUpperCase() || null,
    category_id: form.category_id || "lainnya",
    payment_method: String(form.payment_method ?? "").trim() || null,
    items: (Array.isArray(form.items) ? form.items : []).map((item) => ({
      name: String(item?.name ?? "").trim(),
      quantity: toNumberOrNull(item?.quantity),
      unit_price: toNumberOrNull(item?.unit_price),
      total_price: toNumberOrNull(item?.total_price),
      uncertain: Boolean(item?.uncertain),
    })),
    subtotal: toNumberOrNull(form.subtotal),
    discount: toNumberOrNull(form.discount),
    tax: toNumberOrNull(form.tax),
    service_charge: toNumberOrNull(form.service_charge),
    total: toNumberOrNull(form.total),
    currency: form.currency || "IDR",
    type: "expense",
  };
}

export function createEmptyItem() {
  return {
    key: nextItemKey("new"),
    name: "",
    quantity: "1",
    unit_price: "",
    total_price: "",
    uncertain: false,
  };
}

export function recalculateItem(item, patch) {
  const next = { ...item, ...patch, uncertain: false };
  const qty = toNumberOrNull(next.quantity);
  const unit = toNumberOrNull(next.unit_price);
  if (qty !== null && qty > 0 && unit !== null && unit >= 0) {
    const computed = Math.round((qty * unit + Number.EPSILON) * 100) / 100;
    next.total_price = String(computed);
  }
  return next;
}

export const DUPLICATE_REASON_LABELS = {
  image: "Gambar struk sama",
  receipt_number: "Nomor struk sama",
  merchant_date_total: "Merchant, tanggal, dan total sama",
};
