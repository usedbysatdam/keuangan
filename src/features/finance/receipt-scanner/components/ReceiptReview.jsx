"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  Check,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  BUDGET_ORDER,
  TRANSACTION_CATEGORIES,
} from "@/features/finance/finance-data";
import { formatRupiah } from "@/lib/utils/currency";
import {
  DUPLICATE_REASON_LABELS,
  createEmptyItem,
  recalculateItem,
} from "../utils/receipt-form.js";

const EXPENSE_OPTIONS = [...BUDGET_ORDER, "lainnya"].map((id) => ({
  id,
  ...(TRANSACTION_CATEGORIES[id] || TRANSACTION_CATEGORIES.lainnya),
}));

const PAYMENT_SUGGESTIONS = [
  "Tunai",
  "Debit",
  "Kredit",
  "QRIS",
  "E-Wallet",
  "Transfer",
];

function Field({ id, label, error, flagged = false, uncertain = false, hint, children }) {
  return (
    <div
      className={`field receipt-field${error ? " field--invalid" : ""}${
        flagged ? " receipt-field--flagged" : ""
      }`}
    >
      <label className="field__label receipt-field__label" htmlFor={id}>
        <span>{label}</span>
        {uncertain ? <span className="receipt-flag">Perlu dicek</span> : null}
      </label>
      {children}
      {error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

function MoneyControl({ id, value, onChange, placeholder = "0", ariaInvalid }) {
  return (
    <div className="field__control receipt-money-control">
      <span className="field__prefix" aria-hidden="true">
        Rp
      </span>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-invalid={ariaInvalid ? "true" : undefined}
      />
    </div>
  );
}

function PlainControl({ id, type = "text", value, onChange, placeholder, ariaInvalid, ...rest }) {
  return (
    <div className="field__control">
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-invalid={ariaInvalid ? "true" : undefined}
        {...rest}
      />
    </div>
  );
}

export default function ReceiptReview({
  form,
  onUpdateForm,
  validation,
  uncertainFields = [],
  onVerifyField,
  scanData,
  saving,
  saveError,
  duplicateConfirm,
  onSubmit,
  onScanAgain,
}) {
  const errors = validation?.errors || {};
  const warnings = useMemo(() => validation?.warnings || [], [validation]);
  const totals = validation?.totals || null;

  const flaggedFields = useMemo(() => {
    const set = new Set();
    for (const warning of warnings) {
      if (warning.code === "TOTAL_MISMATCH") set.add("total");
      if (warning.code === "SUBTOTAL_MISMATCH") set.add("subtotal");
      if (warning.code === "ITEM_TOTAL_MISMATCH") set.add("items");
    }
    return set;
  }, [warnings]);

  const duplicateMatches = Array.isArray(duplicateConfirm)
    ? duplicateConfirm
    : scanData?.duplicates?.available === false
      ? []
      : scanData?.duplicates?.matches || [];

  const hasUncertainItems = form.items.some((item) => item.uncertain);
  const showUncertainBanner = uncertainFields.length > 0 || hasUncertainItems;
  const isFlagged = (field) => flaggedFields.has(field);
  const isUncertain = (field) => uncertainFields.includes(field);

  const updateField = (field, value) => {
    onUpdateForm((prev) => ({ ...prev, [field]: value }));
    onVerifyField?.(field);
  };

  const updateItem = (index, field, value) => {
    onUpdateForm((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (field === "quantity" || field === "unit_price") {
          return recalculateItem(item, { [field]: value });
        }
        return { ...item, [field]: value, uncertain: false };
      }),
    }));
    onVerifyField?.("items");
  };

  const addItem = () => {
    onUpdateForm((prev) => ({ ...prev, items: [...prev.items, createEmptyItem()] }));
  };

  const removeItem = (index) => {
    onUpdateForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validation?.valid || saving) return;
    onSubmit?.();
  };

  const totalNumber = Number(form.total);
  const canSave = Boolean(validation?.valid) && !saving;
  const primaryLabel = duplicateConfirm ? "Tetap Simpan" : "Simpan Pengeluaran";

  return (
    <form className="receipt-review" onSubmit={handleSubmit} noValidate>
      {duplicateMatches.length > 0 ? (
        <div className="receipt-banner receipt-banner--duplicate" role="alert">
          <span className="receipt-banner__icon" aria-hidden="true">
            <ShieldAlert />
          </span>
          <div className="receipt-banner__body">
            <strong>
              {duplicateConfirm
                ? "Konfirmasi duplikat diperlukan"
                : "Kemungkinan struk duplikat"}
            </strong>
            <p>
              {duplicateConfirm
                ? "Server menemukan struk serupa yang sudah tersimpan. Jika yakin ini transaksi berbeda, tekan Tetap Simpan."
                : "Struk ini cocok dengan pengeluaran yang sudah pernah dicatat. Periksa dulu sebelum menyimpan."}
            </p>
            <ul className="receipt-duplicate-list">
              {duplicateMatches.map((match, index) => (
                <li key={match.id || `${match.transaction_id}-${index}`}>
                  <div>
                    <strong>{match.merchant_name || "Struk tersimpan"}</strong>
                    <span>
                      {match.transaction_date || "-"} ·{" "}
                      {formatRupiah(Number(match.total_amount) || 0)}
                    </span>
                  </div>
                  {Array.isArray(match.reasons) && match.reasons.length ? (
                    <span className="receipt-duplicate-list__reasons">
                      {match.reasons
                        .map((reason) => DUPLICATE_REASON_LABELS[reason] || reason)
                        .join(" · ")}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {showUncertainBanner ? (
        <div className="receipt-banner receipt-banner--info" role="status">
          <span className="receipt-banner__icon" aria-hidden="true">
            <Info />
          </span>
          <div className="receipt-banner__body">
            <strong>Periksa bagian bertanda kuning</strong>
            <p>
              OCR menandai sebagian data yang kurang yakin. Semua kolom bisa kamu ubah sebelum
              disimpan.
            </p>
          </div>
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className="receipt-banner receipt-banner--warn" role="status">
          <span className="receipt-banner__icon" aria-hidden="true">
            <AlertTriangle />
          </span>
          <div className="receipt-banner__body">
            <strong>Perlu diperiksa</strong>
            <ul className="receipt-warning-list">
              {warnings.map((warning, index) => (
                <li key={`${warning.code}-${warning.item_index ?? index}`}>{warning.message}</li>
              ))}
            </ul>
            <p className="receipt-banner__footnote">
              Selisih perhitungan tidak menolak struk. Total yang kamu konfirmasi tetap yang
              dicatat.
            </p>
          </div>
        </div>
      ) : null}

      {saveError ? (
        <div className="receipt-banner receipt-banner--danger" role="alert">
          <span className="receipt-banner__icon" aria-hidden="true">
            <AlertTriangle />
          </span>
          <div className="receipt-banner__body">
            <strong>Gagal menyimpan</strong>
            <p>{saveError}</p>
          </div>
        </div>
      ) : null}

      <section className="receipt-section" aria-label="Informasi struk">
        <div className="receipt-section__head">
          <h3>Informasi Struk</h3>
        </div>

        <div className="receipt-fields-grid">
          <Field
            id="receipt-merchant"
            label="Merchant / Toko"
            error={errors.merchant}
            uncertain={isUncertain("merchant")}
          >
            <PlainControl
              id="receipt-merchant"
              value={form.merchant}
              onChange={(event) => updateField("merchant", event.target.value)}
              placeholder="Contoh: Indomaret"
              maxLength={100}
              autoComplete="off"
              ariaInvalid={Boolean(errors.merchant)}
            />
          </Field>

          <div className="receipt-field-row">
            <Field
              id="receipt-date"
              label="Tanggal"
              error={errors.transaction_date}
              uncertain={isUncertain("transaction_date")}
            >
              <PlainControl
                id="receipt-date"
                type="date"
                value={form.transaction_date}
                onChange={(event) => updateField("transaction_date", event.target.value)}
                ariaInvalid={Boolean(errors.transaction_date)}
              />
            </Field>

            <Field
              id="receipt-time"
              label="Waktu (opsional)"
              error={errors.transaction_time}
            >
              <PlainControl
                id="receipt-time"
                type="time"
                value={form.transaction_time}
                onChange={(event) => updateField("transaction_time", event.target.value)}
                ariaInvalid={Boolean(errors.transaction_time)}
              />
            </Field>
          </div>

          <div className="receipt-field-row">
            <Field
              id="receipt-number"
              label="Nomor Struk (opsional)"
              error={errors.receipt_number}
            >
              <PlainControl
                id="receipt-number"
                value={form.receipt_number}
                onChange={(event) => updateField("receipt_number", event.target.value)}
                placeholder="TRX-123456"
                maxLength={60}
                autoComplete="off"
                ariaInvalid={Boolean(errors.receipt_number)}
              />
            </Field>

            <Field
              id="receipt-payment"
              label="Metode Pembayaran"
              error={errors.payment_method}
            >
              <div className="field__control">
                <input
                  id="receipt-payment"
                  type="text"
                  list="receipt-payment-options"
                  value={form.payment_method}
                  onChange={(event) => updateField("payment_method", event.target.value)}
                  placeholder="Tunai / QRIS / Debit"
                  maxLength={60}
                  autoComplete="off"
                />
                <datalist id="receipt-payment-options">
                  {PAYMENT_SUGGESTIONS.map((method) => (
                    <option key={method} value={method} />
                  ))}
                </datalist>
              </div>
            </Field>
          </div>

          <Field
            id="receipt-category"
            label="Kategori Pengeluaran"
            error={errors.category_id}
            uncertain={isUncertain("category")}
          >
            <div className="field__control field__control--select">
              <select
                id="receipt-category"
                value={form.category_id}
                onChange={(event) => updateField("category_id", event.target.value)}
                aria-invalid={Boolean(errors.category_id)}
              >
                {EXPENSE_OPTIONS.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
          </Field>
        </div>
      </section>

      <section className="receipt-section" aria-label="Item struk">
        <div className="receipt-section__head">
          <h3>Item Struk</h3>
          <span className="receipt-section__meta">
            {form.items.length} item
            {totals ? ` · ${formatRupiah(totals.itemsTotal)}` : ""}
          </span>
        </div>

        {form.items.length === 0 ? (
          <p className="receipt-empty-items">
            Rincian item belum terbaca. Kamu bisa menambah item manual atau tetap menyimpan total
            saja.
          </p>
        ) : (
          <div className="receipt-items">
            {form.items.map((item, index) => {
              const nameError = errors[`items.${index}.name`];
              const qtyError = errors[`items.${index}.quantity`];
              const unitError = errors[`items.${index}.unit_price`];
              const totalError = errors[`items.${index}.total_price`];
              const baseId = `receipt-item-${index}`;
              return (
                <div
                  key={item.key}
                  className={`receipt-item${item.uncertain ? " receipt-item--uncertain" : ""}`}
                >
                  <div className="receipt-item__head">
                    <span className="receipt-item__index">Item {index + 1}</span>
                    {item.uncertain ? <span className="receipt-flag">Perlu dicek</span> : null}
                    <button
                      type="button"
                      className="receipt-item__remove"
                      onClick={() => removeItem(index)}
                      aria-label={`Hapus item ${index + 1}`}
                      title="Hapus item"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>

                  <Field
                    id={`${baseId}-name`}
                    label="Nama item"
                    error={nameError}
                  >
                    <PlainControl
                      id={`${baseId}-name`}
                      value={item.name}
                      onChange={(event) => updateItem(index, "name", event.target.value)}
                      placeholder="Contoh: Air Mineral 600ML"
                      maxLength={120}
                      autoComplete="off"
                      ariaInvalid={Boolean(nameError)}
                    />
                  </Field>

                  <div className="receipt-item__grid">
                    <Field id={`${baseId}-qty`} label="Qty" error={qtyError}>
                      <div className="field__control">
                        <input
                          id={`${baseId}-qty`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(index, "quantity", event.target.value)
                          }
                          aria-invalid={qtyError ? "true" : undefined}
                        />
                      </div>
                    </Field>

                    <Field id={`${baseId}-unit`} label="Harga satuan" error={unitError}>
                      <MoneyControl
                        id={`${baseId}-unit`}
                        value={item.unit_price}
                        onChange={(event) =>
                          updateItem(index, "unit_price", event.target.value)
                        }
                        ariaInvalid={Boolean(unitError)}
                      />
                    </Field>

                    <Field id={`${baseId}-total`} label="Total item" error={totalError}>
                      <MoneyControl
                        id={`${baseId}-total`}
                        value={item.total_price}
                        onChange={(event) =>
                          updateItem(index, "total_price", event.target.value)
                        }
                        ariaInvalid={Boolean(totalError)}
                      />
                    </Field>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button type="button" className="btn btn--soft btn--sm receipt-add-item" onClick={addItem}>
          <Plus aria-hidden="true" />
          Tambah Item
        </button>
      </section>

      <section className="receipt-section" aria-label="Ringkasan pembayaran">
        <div className="receipt-section__head">
          <h3>Ringkasan Pembayaran</h3>
          <span className="receipt-section__meta">IDR</span>
        </div>

        <div className="receipt-summary-grid">
          <Field id="receipt-subtotal" label="Subtotal" error={errors.subtotal} flagged={isFlagged("subtotal")}>
            <MoneyControl
              id="receipt-subtotal"
              value={form.subtotal}
              onChange={(event) => updateField("subtotal", event.target.value)}
              ariaInvalid={Boolean(errors.subtotal)}
            />
          </Field>

          <Field id="receipt-discount" label="Diskon" error={errors.discount}>
            <MoneyControl
              id="receipt-discount"
              value={form.discount}
              onChange={(event) => updateField("discount", event.target.value)}
              ariaInvalid={Boolean(errors.discount)}
            />
          </Field>

          <Field id="receipt-tax" label="Pajak (PPN)" error={errors.tax}>
            <MoneyControl
              id="receipt-tax"
              value={form.tax}
              onChange={(event) => updateField("tax", event.target.value)}
              ariaInvalid={Boolean(errors.tax)}
            />
          </Field>

          <Field id="receipt-service" label="Biaya Layanan" error={errors.service_charge}>
            <MoneyControl
              id="receipt-service"
              value={form.service_charge}
              onChange={(event) => updateField("service_charge", event.target.value)}
              ariaInvalid={Boolean(errors.service_charge)}
            />
          </Field>
        </div>

        <div
          className={`receipt-total-card${isFlagged("total") ? " is-flagged" : ""}${
            isUncertain("total") ? " is-uncertain" : ""
          }`}
        >
          <Field
            id="receipt-total"
            label="Total Pembayaran"
            error={errors.total}
            flagged={isFlagged("total")}
            uncertain={isUncertain("total")}
            hint={
              Number.isFinite(totalNumber) && totalNumber > 0
                ? `Akan dicatat sebagai pengeluaran ${formatRupiah(totalNumber)}.`
                : "Total yang kamu konfirmasi adalah nominal yang disimpan."
            }
          >
            <MoneyControl
              id="receipt-total"
              value={form.total}
              onChange={(event) => updateField("total", event.target.value)}
              ariaInvalid={Boolean(errors.total)}
            />
          </Field>
          {totals?.expectedTotal !== null && totals?.expectedTotal !== undefined ? (
            <p className="receipt-total-card__calc">
              Subtotal − diskon + pajak + layanan ={" "}
              <strong className="tabular">{formatRupiah(totals.expectedTotal)}</strong>
            </p>
          ) : null}
        </div>
      </section>

      <div className="receipt-review__actions">
        {!canSave && !saving ? (
          <p className="receipt-save-hint" role="status">
            Lengkapi kolom yang ditandai sebelum menyimpan.
          </p>
        ) : null}
        <div className="receipt-review__buttons">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onScanAgain}
            disabled={saving}
          >
            <RefreshCw aria-hidden="true" />
            Pindai Ulang
          </button>
          <button type="submit" className="btn btn--primary" disabled={!canSave}>
            {saving ? (
              <Loader2 className="receipt-spin" aria-hidden="true" />
            ) : (
              <Check aria-hidden="true" />
            )}
            {saving ? "Menyimpan..." : primaryLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
