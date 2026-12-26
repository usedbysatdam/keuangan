import test from "node:test";
import assert from "node:assert/strict";

import { parseReceipt } from "../src/features/finance/receipt-scanner/services/receipt-parser.js";
import {
  normalizeReceiptDraft,
  validateReceiptDraft,
} from "../src/features/finance/receipt-scanner/services/receipt-validator.js";
import { findDuplicateReceipts } from "../src/features/finance/receipt-scanner/services/receipt-repository.js";
import {
  detectImageMime,
  validateReceiptImageBuffer,
} from "../src/features/finance/receipt-scanner/services/image-processor.js";
import {
  parseCurrencyAmount,
  extractAmounts,
} from "../src/features/finance/receipt-scanner/utils/normalize-receipt.js";
import {
  buildReceiptPayload,
  receiptDraftToForm,
} from "../src/features/finance/receipt-scanner/utils/receipt-form.js";

const TODAY = "2026-12-26";

test("parses Indonesian supermarket receipt with discounts and cash payment", () => {
  const text = `
INDOMARET
Jl. Merdeka No. 10
Tanggal 26/12/2026 14:35
No. Struk: TRX-123456
AIR MINERAL 600ML 2 x Rp5.000 Rp10.000
ROTI TAWAR Rp15.000
SUBTOTAL Rp25.000
DISKON -Rp2.000
PPN Rp2.000
TOTAL Rp25.000
TUNAI Rp50.000
KEMBALI Rp25.000
`;
  const draft = parseReceipt(text, { confidence: 92 });
  assert.equal(draft.merchant, "Indomaret");
  assert.equal(draft.transaction_date, "2026-12-26");
  assert.equal(draft.transaction_time, "14:35");
  assert.equal(draft.receipt_number, "TRX-123456");
  assert.equal(draft.currency, "IDR");
  assert.equal(draft.category_id, "belanja");
  assert.equal(draft.payment_method, "Cash");
  assert.equal(draft.subtotal, 25000);
  assert.equal(draft.discount, 2000);
  assert.equal(draft.tax, 2000);
  assert.equal(draft.total, 25000);
  assert.equal(draft.items.length, 2);
  assert.deepEqual(
    {
      name: draft.items[0].name,
      quantity: draft.items[0].quantity,
      unit_price: draft.items[0].unit_price,
      total_price: draft.items[0].total_price,
    },
    { name: "Air Mineral 600ML", quantity: 2, unit_price: 5000, total_price: 10000 }
  );

  const validation = validateReceiptDraft(draft, { todayKey: TODAY });
  assert.equal(validation.valid, true);
  assert.equal(
    validation.warnings.some((warning) => warning.code === "TOTAL_MISMATCH"),
    false
  );
});

test("parses restaurant receipt with leading quantities, service, tax and QRIS", () => {
  const text = `
WARUNG PADANG SEDERHANA
Jl. Sudirman No. 8
Tanggal: 15-11-2025  Waktu: 19:45
No. Nota: NOTA-7788
2 Nasi Rendang 60.000
1 Es Teh 8.000
Subtotal Rp68.000
Service 5% Rp3.400
PB1 (Pajak) Rp4.420
Grand Total Rp75.820
Pembayaran: QRIS
`;
  const draft = parseReceipt(text, { confidence: 88 });
  assert.equal(draft.transaction_date, "2025-11-15");
  assert.equal(draft.transaction_time, "19:45");
  assert.equal(draft.receipt_number, "NOTA-7788");
  assert.equal(draft.payment_method, "QRIS");
  assert.equal(draft.category_id, "makan");
  assert.equal(draft.subtotal, 68000);
  assert.equal(draft.service_charge, 3400);
  assert.equal(draft.tax, 4420);
  assert.equal(draft.total, 75820);
  assert.equal(draft.items.length, 2);
  assert.equal(draft.items[0].quantity, 2);
  assert.equal(draft.items[0].unit_price, 30000);
  assert.equal(draft.items[0].total_price, 60000);

  const validation = validateReceiptDraft(draft, { todayKey: TODAY });
  assert.equal(validation.valid, true);
  assert.deepEqual(validation.warnings, []);
});

test("uses dot thousand separators and Rupiah prefixes without corrupting large amounts", () => {
  assert.equal(parseCurrencyAmount("Rp 1.250.000"), 1250000);
  assert.equal(parseCurrencyAmount("IDR 75.000"), 75000);
  assert.equal(parseCurrencyAmount("-2.000"), -2000);
  const amounts = extractAmounts("TOTAL Rp1.250.000");
  assert.equal(amounts.at(-1).value, 1250000);
});

test("returns null for missing merchant/date/total instead of inventing values", () => {
  const draft = parseReceipt(`
INDOMARET
AIR MINERAL 600ML 5.000
`, { confidence: 90 });
  assert.equal(draft.merchant, "Indomaret");
  assert.equal(draft.transaction_date, null);
  assert.equal(draft.total, null);
  assert.ok(draft.uncertain_fields.includes("transaction_date"));
  assert.ok(draft.uncertain_fields.includes("total"));

  const normalized = normalizeReceiptDraft(draft);
  assert.equal(normalized.transaction_date, null);
  assert.equal(normalized.total, null);
  assert.equal(normalized.discount, null);
  assert.equal(normalized.tax, null);
  assert.equal(normalized.service_charge, null);
  const validation = validateReceiptDraft(draft, { todayKey: TODAY });
  assert.equal(validation.valid, false);
  assert.ok(validation.errors.transaction_date);
  assert.ok(validation.errors.total);
});

test("flags arithmetic mismatch as warning but keeps user-confirmed total", () => {
  const input = {
    merchant: "Toko Contoh",
    transaction_date: "2026-12-01",
    category_id: "belanja",
    payment_method: "Debit",
    items: [{ name: "Paket Sembako", quantity: 1, unit_price: 100000, total_price: 100000 }],
    subtotal: 100000,
    discount: 0,
    tax: 0,
    service_charge: 0,
    total: 120000,
    currency: "IDR",
  };
  const validation = validateReceiptDraft(input, { todayKey: TODAY });
  assert.equal(validation.valid, true);
  const mismatch = validation.warnings.find((warning) => warning.code === "TOTAL_MISMATCH");
  assert.ok(mismatch);
  assert.equal(mismatch.expected, 100000);
  assert.equal(mismatch.actual, 120000);
  assert.equal(normalizeReceiptDraft(input).total, 120000);
});

test("rejects negative prices, zero quantity, invalid category and future date", () => {
  const base = {
    merchant: "Toko Contoh",
    transaction_date: TODAY,
    category_id: "belanja",
    items: [{ name: "Item", quantity: 1, unit_price: 10000, total_price: 10000 }],
    subtotal: 10000,
    total: 10000,
    currency: "IDR",
  };
  assert.equal(validateReceiptDraft(base, { todayKey: TODAY }).valid, true);

  const negative = validateReceiptDraft(
    {
      ...base,
      items: [{ name: "Item", quantity: 1, unit_price: -1000, total_price: 10000 }],
    },
    { todayKey: TODAY }
  );
  assert.equal(negative.valid, false);
  assert.ok(negative.errors["items.0.unit_price"]);

  const zeroQty = validateReceiptDraft(
    {
      ...base,
      items: [{ name: "Item", quantity: 0, unit_price: 10000, total_price: 0 }],
    },
    { todayKey: TODAY }
  );
  assert.equal(zeroQty.valid, false);
  assert.ok(zeroQty.errors["items.0.quantity"]);

  const future = validateReceiptDraft(
    { ...base, transaction_date: "2026-12-27" },
    { todayKey: TODAY }
  );
  assert.equal(future.valid, false);
  assert.ok(future.errors.transaction_date);

  const badCategory = validateReceiptDraft(
    { ...base, category_id: "pemasukan" },
    { todayKey: TODAY }
  );
  assert.equal(badCategory.valid, false);
  assert.ok(badCategory.errors.category_id);
});

test("flags individual item total mismatch in warnings", () => {
  const input = {
    merchant: "Toko Contoh",
    transaction_date: "2026-12-01",
    category_id: "belanja",
    items: [{ name: "Kopi", quantity: 2, unit_price: 15000, total_price: 40000 }],
    subtotal: 40000,
    total: 40000,
    currency: "IDR",
  };
  const validation = validateReceiptDraft(input, { todayKey: TODAY });
  assert.equal(validation.valid, true);
  assert.ok(validation.warnings.some((warning) => warning.code === "ITEM_TOTAL_MISMATCH"));
});

test("form conversion preserves nulls and builds numeric payload", () => {
  const draft = parseReceipt(
    `INDOMARET
Tanggal 26/12/2026
ROTI 15.000
TOTAL 15.000
`,
    { confidence: 90 }
  );
  const form = receiptDraftToForm(draft);
  assert.equal(form.merchant, "Indomaret");
  assert.equal(form.items.length, 1);
  const payload = buildReceiptPayload(form);
  assert.equal(payload.total, 15000);
  assert.equal(payload.items[0].quantity, 1);
  assert.equal(payload.items[0].total_price, 15000);
  assert.equal(validateReceiptDraft(payload, { todayKey: TODAY }).valid, true);
});

test("duplicate lookup reports image, receipt number and merchant/date/total reasons", async () => {
  const row = {
    id: "scan-1",
    merchant_name: "Indomaret",
    receipt_number: "TRX-123456",
    transaction_date: "2026-12-01",
    total_amount: 50000,
    image_hash: "a".repeat(64),
    transaction_id: "tx_1",
    created_at: "2026-12-01T10:00:00.000Z",
  };
  const builder = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    order() {
      return this;
    },
    limit() {
      return Promise.resolve({ data: [row], error: null });
    },
  };
  const supabase = { from: () => builder };
  const result = await findDuplicateReceipts(supabase, "user-1", {
    receipt: {
      merchant: " INDOMARET ",
      receipt_number: "trx-123456",
      transaction_date: "2026-12-01",
      total: 50000,
    },
    imageHash: "a".repeat(64),
  });
  assert.equal(result.available, true);
  assert.equal(result.matches.length, 1);
  assert.deepEqual(result.matches[0].reasons.sort(), [
    "image",
    "merchant_date_total",
    "receipt_number",
  ]);
});

test("duplicate lookup degrades safely before migration", async () => {
  const builder = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    order() {
      return this;
    },
    limit() {
      return Promise.resolve({ data: null, error: { code: "42P01" } });
    },
  };
  const result = await findDuplicateReceipts({ from: () => builder }, "user-1", {
    receipt: { merchant: "Toko", transaction_date: "2026-12-01", total: 10000 },
    imageHash: null,
  });
  assert.deepEqual(result, { available: false, matches: [] });
});

test("image validation detects magic bytes and rejects unsupported/mismatched files", () => {
  const jpeg = Buffer.alloc(16);
  jpeg[0] = 0xff;
  jpeg[1] = 0xd8;
  jpeg[2] = 0xff;
  assert.equal(detectImageMime(jpeg), "image/jpeg");
  assert.equal(validateReceiptImageBuffer(jpeg, "image/jpeg").mime, "image/jpeg");
  assert.throws(
    () => validateReceiptImageBuffer(jpeg, "image/png"),
    (error) => error.code === "IMAGE_TYPE_MISMATCH"
  );
  assert.throws(
    () => validateReceiptImageBuffer(Buffer.from("plain text file, not image"), "image/jpeg"),
    (error) => error.code === "UNSUPPORTED_IMAGE_TYPE"
  );
});
