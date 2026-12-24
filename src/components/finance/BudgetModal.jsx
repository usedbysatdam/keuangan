"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import Modal from "@/components/shared/Modal";
import { useToast } from "@/components/shared/Toast";
import { useFinance } from "@/features/finance/finance-context";
import { validateBudgetAmount } from "@/lib/validations/finance";
import { digitsOnly, formatNumber, formatRupiah } from "@/lib/utils/currency";

function BudgetForm({ budget, onClose }) {
  const { updateBudget } = useFinance();
  const { toast } = useToast();
  const [digits, setDigits] = useState(() => String(Math.round(Number(budget.amount) || 0)));
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const message = validateBudgetAmount(digits);
    if (message) {
      setError(message);
      return;
    }
    updateBudget(budget.categoryId, Number(digits));
    toast({
      title: "Anggaran diperbarui",
      description: `${budget.label} · ${formatRupiah(Number(digits))}`,
      tone: "success",
    });
    onClose();
  };

  return (
    <div className="modal-body">
      <div className="modal-head">
        <div>
          <p className="eyebrow">Rencana belanja</p>
          <h2 id="budget-modal-title">Atur anggaran</h2>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--surface"
          onClick={onClose}
          aria-label="Tutup pengaturan anggaran"
        >
          <X aria-hidden="true" />
        </button>
      </div>

      <form className="entry-form" onSubmit={handleSubmit} noValidate>
        <div className="budget-modal__target">
          <AppIconTile icon={budget.icon} variant={budget.tile} size="md" />
          <div>
            <strong>{budget.label}</strong>
            <small>Terpakai {formatRupiah(budget.spent)} bulan ini</small>
          </div>
        </div>

        <div className={`field${error ? " field--invalid" : ""}`}>
          <label className="field__label" htmlFor="budget-amount">
            Batas anggaran bulanan
          </label>
          <div className="field__control">
            <span className="field__prefix">Rp</span>
            <input
              id="budget-amount"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={digits ? formatNumber(Number(digits)) : ""}
              onChange={(event) => {
                setDigits(digitsOnly(event.target.value).slice(0, 10));
                if (error) setError("");
              }}
              placeholder="0"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "budget-amount-error" : "budget-amount-hint"}
            />
          </div>
          {error ? (
            <p className="field__error" id="budget-amount-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="field__hint" id="budget-amount-hint">
              Anggaran bisa diubah kapan saja tanpa memengaruhi transaksi yang sudah tercatat.
            </p>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="btn btn--primary">
            <Check aria-hidden="true" />
            Simpan anggaran
          </button>
        </div>
      </form>
    </div>
  );
}

export default function BudgetModal({ open, onClose, budget }) {
  // BudgetForm mounts fresh each time a budget is selected, so its inputs start
  // from the saved amount without a reset effect.
  return (
    <Modal open={open} onClose={onClose} labelledBy="budget-modal-title" size="sm">
      {budget ? (
        <BudgetForm key={`${budget.categoryId}:${budget.amount}`} budget={budget} onClose={onClose} />
      ) : null}
    </Modal>
  );
}
