import { toDateKey } from "@/lib/utils/date";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateTransactionInput(input) {
  const errors = {};
  const name = String(input?.name ?? "").trim();
  const amount = Number(input?.amount);
  const type = input?.type === "income" ? "income" : "expense";
  const categoryId = String(input?.categoryId ?? "");
  const date = String(input?.date ?? "");

  if (name.length < 2) errors.name = "Nama transaksi minimal 2 karakter.";
  if (name.length > 80) errors.name = "Nama transaksi maksimal 80 karakter.";
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = "Nominal harus lebih dari Rp0.";
  if (amount > 1_000_000_000) errors.amount = "Nominal terlalu besar.";
  if (!categoryId) errors.categoryId = "Pilih kategori.";
  if (!DATE_PATTERN.test(date)) errors.date = "Tanggal tidak valid.";
  if (!errors.date && date > toDateKey(new Date())) {
    errors.date = "Tanggal tidak boleh di masa depan.";
  }
  if (type === "income" && categoryId === "") errors.categoryId = "Pilih kategori pemasukan.";

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateBillInput(input) {
  const errors = {};
  const name = String(input?.name ?? "").trim();
  const amount = Number(input?.amount);
  const typeId = String(input?.typeId ?? "");
  const dueDate = String(input?.dueDate ?? "");
  const period = String(input?.period ?? "");

  if (name.length < 2) errors.name = "Nama tagihan minimal 2 karakter.";
  if (name.length > 80) errors.name = "Nama tagihan maksimal 80 karakter.";
  if (!Number.isFinite(amount) || amount <= 0) errors.amount = "Nominal harus lebih dari Rp0.";
  if (amount > 1_000_000_000) errors.amount = "Nominal terlalu besar.";
  if (!typeId) errors.typeId = "Pilih jenis tagihan.";
  if (!DATE_PATTERN.test(dueDate)) errors.dueDate = "Tanggal jatuh tempo tidak valid.";
  if (!/^\d{4}-\d{2}$/.test(period)) errors.period = "Periode tidak valid.";

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateBudgetAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return "Anggaran harus lebih dari Rp0.";
  if (amount > 1_000_000_000) return "Anggaran terlalu besar.";
  return null;
}
