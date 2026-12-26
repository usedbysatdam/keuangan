"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  Delete,
  Globe,
  MessageSquareText,
  Plus,
  ReceiptText,
  RefreshCw,
  ScanLine,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import Modal from "@/components/shared/Modal";
import { useToast } from "@/components/shared/Toast";
import { useFinance } from "@/features/finance/finance-context";
import {
  BILL_TYPES,
  BUDGET_ORDER,
  INCOME_CATEGORIES,
  TRANSACTION_CATEGORIES,
  detectBillBrand,
} from "@/features/finance/finance-data";
import {
  validateBillInput,
  validateTransactionInput,
} from "@/lib/validations/finance";
import { digitsOnly, formatCommaNumber, formatRupiah } from "@/lib/utils/currency";
import {
  addDays,
  diffInDays,
  formatMonthKey,
  getDaysInMonth,
  getMonthKey,
  shiftMonthKey,
  toDateKey,
} from "@/lib/utils/date";

const EXPENSE_CATEGORIES = BUDGET_ORDER.map((id) => ({
  id,
  ...TRANSACTION_CATEGORIES[id],
}));

const FREQUENCY_LABELS = {
  monthly: "Bulanan",
  weekly: "Mingguan",
  once: "Sekali",
};

const DAYS_IN_PICKER = Array.from({ length: 31 }, (_, i) => i + 1);

/** Evaluate a simple arithmetic expression like "50000+45000" safely without eval. */
function evaluateCalcExpression(expr) {
  const cleaned = String(expr || "").replace(/[^\d+\-*/.]/g, "");
  if (!cleaned) return 0;
  const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return 0;

  let numbers = [];
  let ops = [];
  let expectNumber = true;

  for (const token of tokens) {
    if (/^\d/.test(token)) {
      numbers.push(parseFloat(token));
      expectNumber = false;
    } else if (!expectNumber) {
      ops.push(token);
      expectNumber = true;
    }
  }

  if (numbers.length === 0) return 0;

  // Handle * and / first
  for (let i = 0; i < ops.length; ) {
    if (ops[i] === "*" || ops[i] === "/") {
      const a = numbers[i];
      const b = numbers[i + 1] ?? 1;
      const res = ops[i] === "*" ? a * b : b === 0 ? a : a / b;
      numbers.splice(i, 2, res);
      ops.splice(i, 1);
    } else {
      i += 1;
    }
  }

  let total = numbers[0] || 0;
  for (let i = 0; i < ops.length; i += 1) {
    const next = numbers[i + 1] ?? 0;
    if (ops[i] === "+") total += next;
    else if (ops[i] === "-") total -= next;
  }

  return Math.max(0, Math.round(total));
}

function formatCalcDisplay(expr) {
  if (!expr) return "0";
  return expr.replace(/\d+/g, (chunk) => formatCommaNumber(Number(chunk)));
}

/** Lightweight Indonesian chat-line parser ("Kopi susu 22rb", "Gaji 850k"). */
function parseChatEntry(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;

  const amountMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)?/i);
  if (!amountMatch) return null;

  let num = parseFloat(amountMatch[1].replace(/,/g, "."));
  const unit = (amountMatch[2] || "").toLowerCase();
  if (unit === "jt" || unit === "juta") num *= 1_000_000;
  else if (unit === "rb" || unit === "ribu" || unit === "k") num *= 1_000;
  else if (amountMatch[1].includes(".") && /\.\d{3}$/.test(amountMatch[1])) {
    num = Number(amountMatch[1].replace(/\./g, ""));
  }
  const amount = Math.round(num);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const name = raw
    .replace(amountMatch[0], "")
    .replace(/\b(rp|idr)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const lower = raw.toLowerCase();
  const isIncome = /\b(gaji|bonus|beasiswa|uang saku|freelance|masuk|terima)\b/.test(lower);

  let categoryId = isIncome ? "pemasukan" : "lainnya";
  let incomeKind = "gaji";
  if (isIncome) {
    if (/beasiswa/.test(lower)) incomeKind = "beasiswa";
    else if (/saku/.test(lower)) incomeKind = "uang-saku";
    else if (/freelance/.test(lower)) incomeKind = "freelance";
  } else if (/\b(kopi|makan|sarapan|siang|malam|minum|nasi|bakso|mie|jajan|snack)\b/.test(lower)) {
    categoryId = "makan";
  } else if (/\b(gojek|grab|ojol|bensin|parkir|kereta|krl|bus|transjakarta|tol)\b/.test(lower)) {
    categoryId = "transport";
  } else if (/\b(netflix|spotify|bioskop|nonton|game|canva|youtube|apple)\b/.test(lower)) {
    categoryId = "hiburan";
  } else if (/\b(listrik|pln|indihome|wifi|kuota|xl|telkom|gas|air|bpjs|tagihan)\b/.test(lower)) {
    categoryId = "tagihan";
  } else if (/\b(buku|kursus|kuliah|pulpen|kampus|fotokopi)\b/.test(lower)) {
    categoryId = "pendidikan";
  } else if (/\b(obat|dokter|apotek|vitamin|klinik)\b/.test(lower)) {
    categoryId = "kesehatan";
  } else if (/\b(belanja|tokopedia|shopee|baju|sabun|minimarket|indomaret|alfamart)\b/.test(lower)) {
    categoryId = "belanja";
  }

  return {
    name: name || "Catatan cepat",
    amount,
    type: isIncome ? "income" : "expense",
    categoryId,
    incomeKind,
  };
}

function createTransactionForm() {
  return {
    type: "expense",
    name: "",
    amountExpr: "",
    categoryId: "makan",
    incomeKind: "gaji",
    date: toDateKey(new Date()),
    note: "",
  };
}

function createBillForm(period, todayKey) {
  const currentMonth = getMonthKey(todayKey);
  let defaultMonth = period || currentMonth;
  let defaultDay = 5;

  if (period === currentMonth) {
    const plusThree = addDays(todayKey, 3);
    defaultDay = Number(plusThree.slice(8, 10));
    defaultMonth = getMonthKey(plusThree);
  }

  return {
    name: "",
    amountExpr: "",
    typeId: "rumah",
    frequency: "monthly",
    dueDay: defaultDay,
    startMonth: defaultMonth,
    note: "",
    paid: false,
    dismissedBrandId: null,
    categoryTouched: false,
  };
}

function resolveBillDueDate(startMonth, dueDay) {
  const maxDay = getDaysInMonth(startMonth);
  const clamped = Math.min(Math.max(1, Number(dueDay) || 1), maxDay);
  return `${startMonth}-${String(clamped).padStart(2, "0")}`;
}

function createFormSession(key, initialMode, period, todayKey) {
  const normalizedMode =
    initialMode === "bill" || initialMode === "chat" ? initialMode : "transaction";
  return {
    key,
    mode: normalizedMode,
    txForm: { ...createTransactionForm(), date: todayKey },
    billForm: createBillForm(period, todayKey),
    chatInput: "",
    showKeypad: normalizedMode === "bill",
    dayPickerOpen: false,
    showNoteField: false,
    errors: {},
  };
}

export default function AddEntryModal({
  open,
  onClose,
  initialMode = "transaction",
  period,
  onOpenScan,
}) {
  const { addTransaction, addBill, todayKey } = useFinance();
  const { toast } = useToast();

  const resetKey = `${open ? "open" : "closed"}|${initialMode}|${period}|${todayKey}`;
  const [stored, setStored] = useState(() =>
    createFormSession(resetKey, initialMode, period, todayKey)
  );
  const session =
    stored.key === resetKey
      ? stored
      : createFormSession(resetKey, initialMode, period, todayKey);
  const {
    mode,
    txForm,
    billForm,
    chatInput,
    showKeypad,
    dayPickerOpen,
    showNoteField,
    errors,
  } = session;

  const updateSession = (updater) => {
    setStored((prev) => {
      const base =
        prev.key === resetKey
          ? prev
          : createFormSession(resetKey, initialMode, period, todayKey);
      const patch = typeof updater === "function" ? updater(base) : updater;
      return { ...base, ...patch };
    });
  };

  const setErrors = (nextErrors) =>
    updateSession((base) => ({
      errors: typeof nextErrors === "function" ? nextErrors(base.errors) : nextErrors,
    }));

  const updateTx = (patch) => {
    updateSession((base) => ({
      txForm: { ...base.txForm, ...patch },
      errors: Object.keys(base.errors).length
        ? Object.fromEntries(
            Object.entries(base.errors).filter(([k]) => !(k in patch))
          )
        : base.errors,
    }));
  };

  const updateBill = (patch) => {
    updateSession((base) => ({
      billForm: { ...base.billForm, ...patch },
      errors: Object.keys(base.errors).length
        ? Object.fromEntries(
            Object.entries(base.errors).filter(([k]) => !(k in patch))
          )
        : base.errors,
    }));
  };

  const recognizedBrand = useMemo(() => {
    if (mode !== "bill") return null;
    const match = detectBillBrand(billForm.name);
    if (!match || match.id === billForm.dismissedBrandId) return null;
    return match;
  }, [mode, billForm.name, billForm.dismissedBrandId]);

  const effectiveBillTypeId =
    !billForm.categoryTouched && recognizedBrand
      ? recognizedBrand.typeId
      : billForm.typeId;

  const billDueDate = useMemo(
    () => resolveBillDueDate(billForm.startMonth, billForm.dueDay),
    [billForm.startMonth, billForm.dueDay]
  );

  const billDueHint = useMemo(() => {
    const diff = diffInDays(billDueDate, todayKey);
    const dayNum = Number(billDueDate.slice(8, 10));
    const monthShort = formatMonthKey(billForm.startMonth).split(" ")[0];
    const currentMonthDue = resolveBillDueDate(getMonthKey(todayKey), billForm.dueDay);
    const currentPassed =
      billForm.startMonth !== getMonthKey(todayKey) &&
      diffInDays(currentMonthDue, todayKey) < 0;

    if (currentPassed) {
      const curMonthShort = formatMonthKey(getMonthKey(todayKey)).split(" ")[0];
      return `Tagihan pertama ${dayNum} ${monthShort}. ${billForm.dueDay} ${curMonthShort} sudah lewat.`;
    }
    if (diff === 0) return `Jatuh tempo hari ini (${dayNum} ${monthShort}).`;
    if (diff === 1) return `Jatuh tempo besok (${dayNum} ${monthShort}).`;
    if (diff > 1) return `Tagihan pertama ${dayNum} ${monthShort} (${diff} hari lagi).`;
    return `Jatuh tempo ${dayNum} ${monthShort} (${Math.abs(diff)} hari lalu).`;
  }, [billDueDate, billForm.startMonth, billForm.dueDay, todayKey]);

  const monthOptions = useMemo(() => {
    const base = getMonthKey(todayKey);
    return [-1, 0, 1, 2, 3, 4].map((offset) => shiftMonthKey(base, offset));
  }, [todayKey]);

  const parsedChat = useMemo(() => parseChatEntry(chatInput), [chatInput]);

  const activeAmountExpr = mode === "bill" ? billForm.amountExpr : txForm.amountExpr;
  const activeAmountValue = useMemo(
    () => evaluateCalcExpression(activeAmountExpr),
    [activeAmountExpr]
  );

  const handleKeypadPress = (key) => {
    const current = mode === "bill" ? billForm.amountExpr : txForm.amountExpr;
    let next = current;

    if (key === "C") {
      next = "";
    } else if (key === "BACK") {
      next = current.slice(0, -1);
    } else if (key === "DONE") {
      const evaluated = evaluateCalcExpression(current);
      next = evaluated > 0 ? String(evaluated) : "";
      if (mode === "bill") updateBill({ amountExpr: next });
      else updateTx({ amountExpr: next });
      updateSession({ showKeypad: false });
      return;
    } else if (["+", "-", "*", "/"].includes(key)) {
      if (!current) return;
      if (/[+\-*/]$/.test(current)) {
        next = current.slice(0, -1) + key;
      } else {
        next = current + key;
      }
    } else if (key === ".") {
      return; // Rupiah amounts are whole integers
    } else {
      const digitsCount = digitsOnly(current).length;
      if (digitsCount >= 11) return;
      if (key === "000" && !current) return;
      next = current === "0" ? (key === "000" ? "0" : key) : current + key;
    }

    if (mode === "bill") updateBill({ amountExpr: next });
    else updateTx({ amountExpr: next });
  };

  const handleTransactionSubmit = (event) => {
    event?.preventDefault();
    const amount = evaluateCalcExpression(txForm.amountExpr);
    const isIncome = txForm.type === "income";
    const incomeCategory =
      INCOME_CATEGORIES.find((category) => category.id === txForm.incomeKind) ||
      INCOME_CATEGORIES[0];
    const categoryId = isIncome ? "pemasukan" : txForm.categoryId;
    const validation = validateTransactionInput({
      name: txForm.name,
      amount,
      type: txForm.type,
      categoryId,
      date: txForm.date,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const expenseCategory = TRANSACTION_CATEGORIES[txForm.categoryId];
    addTransaction({
      type: txForm.type,
      name: txForm.name,
      amount,
      categoryId,
      categoryLabel: isIncome ? incomeCategory.label : expenseCategory.label,
      icon: isIncome ? incomeCategory.icon : expenseCategory.icon,
      tile: isIncome ? incomeCategory.tile : expenseCategory.tile,
      date: txForm.date,
      note: txForm.note,
    });

    toast({
      title: isIncome ? "Pemasukan tercatat" : "Pengeluaran tercatat",
      description: `${txForm.name.trim()} · ${formatRupiah(amount)}`,
      tone: "success",
    });
    onClose();
  };

  const handleBillSubmit = (event) => {
    event?.preventDefault();
    const amount = evaluateCalcExpression(billForm.amountExpr);
    const validation = validateBillInput({
      name: billForm.name,
      amount,
      typeId: effectiveBillTypeId,
      dueDate: billDueDate,
      period: billForm.startMonth,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const selectedType = BILL_TYPES[effectiveBillTypeId] || BILL_TYPES.lainnya;
    addBill({
      name: billForm.name,
      amount,
      typeId: effectiveBillTypeId,
      category:
        !billForm.categoryTouched && recognizedBrand
          ? recognizedBrand.category
          : selectedType.label,
      dueDate: billDueDate,
      period: billForm.startMonth,
      frequency: billForm.frequency,
      tone: recognizedBrand ? recognizedBrand.tone : selectedType.tone,
      icon: recognizedBrand ? recognizedBrand.icon : selectedType.icon,
      iconVariant: recognizedBrand ? recognizedBrand.iconVariant : selectedType.iconVariant,
      note: billForm.note,
      paid: billForm.paid,
    });

    toast({
      title: "Tagihan ditambahkan",
      description: `${billForm.name.trim()} · ${formatRupiah(amount)}${
        billForm.paid ? " · ditandai lunas" : ""
      }`,
      tone: "success",
    });
    onClose();
  };

  const handleChatSubmit = (event) => {
    event?.preventDefault();
    if (!parsedChat) {
      setErrors({ chat: "Contoh format: Kopi susu 22rb atau Gaji 850rb" });
      return;
    }
    const isIncome = parsedChat.type === "income";
    const incomeCategory =
      INCOME_CATEGORIES.find((c) => c.id === parsedChat.incomeKind) || INCOME_CATEGORIES[0];
    const expenseCategory = TRANSACTION_CATEGORIES[parsedChat.categoryId];

    addTransaction({
      type: parsedChat.type,
      name: parsedChat.name,
      amount: parsedChat.amount,
      categoryId: parsedChat.categoryId,
      categoryLabel: isIncome ? incomeCategory.label : expenseCategory.label,
      icon: isIncome ? incomeCategory.icon : expenseCategory.icon,
      tile: isIncome ? incomeCategory.tile : expenseCategory.tile,
      date: todayKey,
      note: "Dicatat lewat Chat",
    });

    toast({
      title: isIncome ? "Pemasukan tercatat" : "Pengeluaran tercatat",
      description: `${parsedChat.name} · ${formatRupiah(parsedChat.amount)}`,
      tone: "success",
    });
    onClose();
  };

  const isFormReady =
    mode === "bill"
      ? activeAmountValue > 0 && billForm.name.trim().length >= 2
      : mode === "transaction"
        ? activeAmountValue > 0 && txForm.name.trim().length >= 2
        : Boolean(parsedChat);

  const sheetTitle =
    mode === "bill"
      ? "Tambah Tagihan"
      : mode === "chat"
        ? "Catat lewat Chat"
        : "Tambah Transaksi";

  const handleTopSubmit = () => {
    if (mode === "bill") handleBillSubmit();
    else if (mode === "chat") handleChatSubmit();
    else handleTransactionSubmit();
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="add-entry-title" size="md" className="modal-panel--sheet">
      <div className="modal-body sheet-modal">
        <div className="sheet-head">
          <button
            type="button"
            className="sheet-circle-btn"
            onClick={onClose}
            aria-label="Tutup formulir"
          >
            <X aria-hidden="true" />
          </button>

          <h2 id="add-entry-title" className="sheet-head__title">
            {sheetTitle}
          </h2>

          <button
            type="button"
            className={`sheet-circle-btn sheet-circle-btn--confirm${isFormReady ? " is-ready" : ""}`}
            onClick={handleTopSubmit}
            aria-label={`Simpan ${sheetTitle.toLowerCase()}`}
          >
            <Check aria-hidden="true" />
          </button>
        </div>

        <div className="entry-mode entry-mode--4" role="tablist" aria-label="Jenis data yang ditambahkan">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "transaction"}
            className={`entry-mode__btn${mode === "transaction" ? " is-active" : ""}`}
            onClick={() => updateSession({ mode: "transaction", errors: {}, dayPickerOpen: false })}
          >
            <Wallet aria-hidden="true" />
            Transaksi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "bill"}
            className={`entry-mode__btn${mode === "bill" ? " is-active" : ""}`}
            onClick={() => updateSession({ mode: "bill", errors: {}, showKeypad: true })}
          >
            <ReceiptText aria-hidden="true" />
            Tagihan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "chat"}
            className={`entry-mode__btn${mode === "chat" ? " is-active" : ""}`}
            onClick={() => updateSession({ mode: "chat", errors: {}, showKeypad: false })}
          >
            <MessageSquareText aria-hidden="true" />
            Chat
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            className="entry-mode__btn"
            onClick={() => {
              onClose();
              onOpenScan?.();
            }}
            aria-label="Scan struk belanja"
          >
            <ScanLine aria-hidden="true" />
            Scan
          </button>
        </div>

        {mode === "chat" ? (
          <form className="entry-form chat-entry-form" onSubmit={handleChatSubmit} noValidate>
            <div className="chat-entry-hero">
              <span className="chat-entry-hero__badge">
                <Sparkles aria-hidden="true" />
                Deteksi otomatis
              </span>
              <p>Tulis singkat seperti mengirim pesan, nominal dan kategori terisi otomatis.</p>
            </div>

            <div className={`field${errors.chat ? " field--invalid" : ""}`}>
              <div className="field__control">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(event) => {
                    updateSession({ chatInput: event.target.value, errors: {} });
                  }}
                  placeholder="Contoh: Kopi susu 22rb atau Gaji part-time 850rb"
                  autoFocus
                  autoComplete="off"
                />
              </div>
              {errors.chat ? (
                <p className="field__error" role="alert">
                  {errors.chat}
                </p>
              ) : null}
            </div>

            <div className="chat-examples">
              {["Kopi susu 22rb", "Makan siang 35rb", "Gojek kampus 18rb", "Gaji 850rb"].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="meta-pill"
                  onClick={() => updateSession({ chatInput: sample, errors: {} })}
                >
                  {sample}
                </button>
              ))}
            </div>

            {parsedChat ? (
              <div className="brand-detected">
                <AppIconTile
                  icon={
                    parsedChat.type === "income"
                      ? INCOME_CATEGORIES.find((c) => c.id === parsedChat.incomeKind)?.icon || "wallet"
                      : TRANSACTION_CATEGORIES[parsedChat.categoryId]?.icon || "wallet"
                  }
                  variant={
                    parsedChat.type === "income"
                      ? "soft-green"
                      : TRANSACTION_CATEGORIES[parsedChat.categoryId]?.tile || "soft-navy"
                  }
                  size="sm"
                />
                <div className="brand-detected__copy">
                  <strong>
                    {parsedChat.name} · {formatRupiah(parsedChat.amount)}
                  </strong>
                  <small>
                    {parsedChat.type === "income" ? "Pemasukan" : "Pengeluaran"} ·{" "}
                    {parsedChat.type === "income"
                      ? INCOME_CATEGORIES.find((c) => c.id === parsedChat.incomeKind)?.label
                      : TRANSACTION_CATEGORIES[parsedChat.categoryId]?.label}
                  </small>
                </div>
              </div>
            ) : null}

            <div className="form-actions">
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="btn btn--primary">
                <Plus aria-hidden="true" />
                Simpan catatan
              </button>
            </div>
          </form>
        ) : (
          <form
            className="entry-form sheet-form"
            onSubmit={mode === "bill" ? handleBillSubmit : handleTransactionSubmit}
            noValidate
          >
            {mode === "transaction" ? (
              <div className="type-switch" role="group" aria-label="Jenis transaksi">
                <button
                  type="button"
                  className={`type-switch__btn${txForm.type === "expense" ? " is-active is-expense" : ""}`}
                  onClick={() =>
                    updateTx({
                      type: "expense",
                      categoryId: txForm.categoryId === "pemasukan" ? "makan" : txForm.categoryId,
                    })
                  }
                  aria-pressed={txForm.type === "expense"}
                >
                  Pengeluaran
                </button>
                <button
                  type="button"
                  className={`type-switch__btn${txForm.type === "income" ? " is-active is-income" : ""}`}
                  onClick={() => updateTx({ type: "income" })}
                  aria-pressed={txForm.type === "income"}
                >
                  Pemasukan
                </button>
              </div>
            ) : null}

            {/* Hero Centered Amount + Name (Video 00:03 - 00:09) */}
            <div className="hero-amount-block">
              <div className="hero-amount-input-wrap">
                <input
                  id={mode === "bill" ? "bill-amount" : "tx-amount"}
                  type="text"
                  inputMode="numeric"
                  className="hero-amount-input tabular"
                  value={formatCalcDisplay(activeAmountExpr)}
                  onFocus={() => updateSession({ showKeypad: true })}
                  onChange={(event) => {
                    const digits = digitsOnly(event.target.value).slice(0, 10);
                    if (mode === "bill") updateBill({ amountExpr: digits });
                    else updateTx({ amountExpr: digits });
                  }}
                  aria-label="Nominal"
                />
                <button
                  type="button"
                  className={`hero-keypad-toggle${showKeypad ? " is-active" : ""}`}
                  onClick={() => updateSession((s) => ({ showKeypad: !s.showKeypad }))}
                  aria-label={showKeypad ? "Sembunyikan kalkulator" : "Tampilkan kalkulator"}
                  title={showKeypad ? "Sembunyikan kalkulator" : "Buka kalkulator"}
                >
                  <Calculator aria-hidden="true" />
                </button>
              </div>

              {errors.amount ? (
                <p className="field__error field__error--center" role="alert">
                  {errors.amount}
                </p>
              ) : null}

              <input
                id={mode === "bill" ? "bill-name" : "tx-name"}
                type="text"
                className="hero-name-input"
                value={mode === "bill" ? billForm.name : txForm.name}
                onFocus={() => updateSession({ showKeypad: false })}
                onChange={(event) => {
                  if (mode === "bill") {
                    updateBill({ name: event.target.value, dismissedBrandId: null });
                  } else {
                    updateTx({ name: event.target.value });
                  }
                }}
                placeholder={
                  mode === "bill"
                    ? "Tagihan Listrik"
                    : txForm.type === "income"
                      ? "Gaji part-time"
                      : "Makan siang"
                }
                maxLength={80}
                autoComplete="off"
                aria-label={mode === "bill" ? "Nama tagihan" : "Nama transaksi"}
              />
              {errors.name ? (
                <p className="field__error field__error--center" role="alert">
                  {errors.name}
                </p>
              ) : null}
            </div>

            {/* Smart Brand Recognition Banner ("Canva dikenali", Video 00:09) */}
            <AnimatePresence initial={false}>
              {recognizedBrand ? (
                <motion.div
                  className="brand-detected"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <AppIconTile
                    icon={recognizedBrand.icon}
                    variant={recognizedBrand.iconVariant}
                    size="sm"
                  />
                  <div className="brand-detected__copy">
                    <strong>{recognizedBrand.label} dikenali</strong>
                    <small>Ikon dan warna mengikuti nama tagihan</small>
                  </div>
                  <button
                    type="button"
                    className="brand-detected__cancel"
                    onClick={() => updateBill({ dismissedBrandId: recognizedBrand.id })}
                  >
                    Batalkan
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {mode === "bill" ? (
              <>
                {/* Pill Schedule Controls (Video 00:03, 00:10 - 00:12) */}
                <div className="bill-pill-grid">
                  <div className="bill-pill-row">
                    <span className="meta-pill meta-pill--static">
                      <Globe aria-hidden="true" />
                      IDR
                    </span>

                    <label className="meta-pill meta-pill--select">
                      <RefreshCw aria-hidden="true" />
                      <span>{FREQUENCY_LABELS[billForm.frequency]}</span>
                      <ChevronDown aria-hidden="true" />
                      <select
                        value={billForm.frequency}
                        onChange={(event) => updateBill({ frequency: event.target.value })}
                        aria-label="Frekuensi tagihan"
                      >
                        <option value="monthly">Bulanan</option>
                        <option value="weekly">Mingguan</option>
                        <option value="once">Sekali</option>
                      </select>
                    </label>
                  </div>

                  <div className="bill-pill-row">
                    <button
                      type="button"
                      className={`meta-pill${dayPickerOpen ? " is-active" : ""}`}
                      onClick={() =>
                        updateSession((s) => ({
                          dayPickerOpen: !s.dayPickerOpen,
                          showKeypad: false,
                        }))
                      }
                      aria-expanded={dayPickerOpen}
                    >
                      <Calendar aria-hidden="true" />
                      <span>Tanggal {billForm.dueDay}</span>
                      <ChevronDown aria-hidden="true" />
                    </button>

                    <label className="meta-pill meta-pill--select">
                      <ArrowRight aria-hidden="true" />
                      <span>Mulai {formatMonthKey(billForm.startMonth)}</span>
                      <ChevronDown aria-hidden="true" />
                      <select
                        value={billForm.startMonth}
                        onChange={(event) => updateBill({ startMonth: event.target.value })}
                        aria-label="Bulan mulai tagihan"
                      >
                        {monthOptions.map((m) => (
                          <option key={m} value={m}>
                            {formatMonthKey(m, { long: true })}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <p className="bill-schedule-hint">{billDueHint}</p>
                </div>

                {/* Inline Day-of-Month Grid Picker (Video 00:10 - 00:11) */}
                <AnimatePresence initial={false}>
                  {dayPickerOpen ? (
                    <motion.div
                      className="day-picker-grid"
                      role="group"
                      aria-label="Pilih tanggal jatuh tempo"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {DAYS_IN_PICKER.map((day) => {
                        const selected = billForm.dueDay === day;
                        return (
                          <button
                            key={day}
                            type="button"
                            className={`day-picker-cell tabular${selected ? " is-selected" : ""}`}
                            onClick={() => {
                              updateBill({ dueDay: day });
                              updateSession({ dayPickerOpen: false });
                            }}
                            aria-pressed={selected}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Category Pill Chips (Video 00:10 - 00:12) */}
                <div className="category-chip-grid" role="group" aria-label="Jenis tagihan">
                  {Object.entries(BILL_TYPES).map(([id, type]) => {
                    const active = effectiveBillTypeId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`cat-pill cat-pill--${type.tone}${active ? " is-active" : ""}`}
                        onClick={() => updateBill({ typeId: id, categoryTouched: true })}
                        aria-pressed={active}
                      >
                        {type.label}
                      </button>
                    );
                  })}
                </div>

                {/* Optional Metadata Pills */}
                <div className="bill-extras-row">
                  <button
                    type="button"
                    className={`meta-pill meta-pill--soft${showNoteField || billForm.note ? " is-active" : ""}`}
                    onClick={() => updateSession((s) => ({ showNoteField: !s.showNoteField }))}
                  >
                    <Plus aria-hidden="true" />
                    Catatan
                  </button>

                  <button
                    type="button"
                    className={`meta-pill meta-pill--soft${billForm.paid ? " is-paid" : ""}`}
                    onClick={() => updateBill({ paid: !billForm.paid })}
                    aria-pressed={billForm.paid}
                  >
                    <Check aria-hidden="true" />
                    {billForm.paid ? "Sudah lunas" : "Tandai lunas"}
                  </button>
                </div>

                {showNoteField ? (
                  <div className="field">
                    <div className="field__control">
                      <input
                        id="bill-note"
                        type="text"
                        value={billForm.note}
                        onChange={(event) => updateBill({ note: event.target.value })}
                        placeholder="Catatan tambahan (opsional)"
                        maxLength={120}
                        autoComplete="off"
                      />
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <div className="field-row">
                  <div className={`field${errors.categoryId ? " field--invalid" : ""}`}>
                    <label className="field__label" htmlFor="tx-category">
                      Kategori
                    </label>
                    <div className="field__control field__control--select">
                      <select
                        id="tx-category"
                        value={txForm.type === "income" ? txForm.incomeKind : txForm.categoryId}
                        onChange={(event) =>
                          txForm.type === "income"
                            ? updateTx({ incomeKind: event.target.value })
                            : updateTx({ categoryId: event.target.value })
                        }
                        aria-invalid={Boolean(errors.categoryId)}
                      >
                        {txForm.type === "income"
                          ? INCOME_CATEGORIES.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.label}
                              </option>
                            ))
                          : EXPENSE_CATEGORIES.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.label}
                              </option>
                            ))}
                      </select>
                    </div>
                  </div>

                  <div className={`field${errors.date ? " field--invalid" : ""}`}>
                    <label className="field__label" htmlFor="tx-date">
                      Tanggal
                    </label>
                    <div className="field__control">
                      <input
                        id="tx-date"
                        type="date"
                        value={txForm.date}
                        max={todayKey}
                        onChange={(event) => updateTx({ date: event.target.value })}
                        aria-invalid={Boolean(errors.date)}
                      />
                    </div>
                  </div>
                </div>

                <div className="field">
                  <div className="field__control">
                    <input
                      id="tx-note"
                      type="text"
                      value={txForm.note}
                      onChange={(event) => updateTx({ note: event.target.value })}
                      placeholder="Catatan (opsional)"
                      maxLength={120}
                      autoComplete="off"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Calculator Keypad (Video 00:04 - 00:06) */}
            <AnimatePresence initial={false}>
              {showKeypad ? (
                <motion.div
                  className="calc-keypad"
                  role="group"
                  aria-label="Kalkulator nominal"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <button type="button" className="calc-key calc-key--fn" onClick={() => handleKeypadPress("C")}>
                    C
                  </button>
                  <button type="button" className="calc-key calc-key--fn" onClick={() => handleKeypadPress("/")}>
                    ÷
                  </button>
                  <button type="button" className="calc-key calc-key--fn" onClick={() => handleKeypadPress("*")}>
                    ×
                  </button>
                  <button
                    type="button"
                    className="calc-key calc-key--fn"
                    onClick={() => handleKeypadPress("BACK")}
                    aria-label="Hapus digit"
                  >
                    <Delete aria-hidden="true" />
                  </button>

                  {["7", "8", "9"].map((n) => (
                    <button key={n} type="button" className="calc-key tabular" onClick={() => handleKeypadPress(n)}>
                      {n}
                    </button>
                  ))}
                  <button type="button" className="calc-key calc-key--fn" onClick={() => handleKeypadPress("-")}>
                    −
                  </button>

                  {["4", "5", "6"].map((n) => (
                    <button key={n} type="button" className="calc-key tabular" onClick={() => handleKeypadPress(n)}>
                      {n}
                    </button>
                  ))}
                  <button type="button" className="calc-key calc-key--fn" onClick={() => handleKeypadPress("+")}>
                    +
                  </button>

                  {["1", "2", "3"].map((n) => (
                    <button key={n} type="button" className="calc-key tabular" onClick={() => handleKeypadPress(n)}>
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="calc-key calc-key--confirm"
                    onClick={() => handleKeypadPress("DONE")}
                    aria-label="Terapkan nominal"
                  >
                    <Check aria-hidden="true" />
                  </button>

                  <button type="button" className="calc-key tabular" onClick={() => handleKeypadPress("000")}>
                    000
                  </button>
                  <button type="button" className="calc-key tabular" onClick={() => handleKeypadPress("0")}>
                    0
                  </button>
                  <button
                    type="button"
                    className="calc-key calc-key--muted"
                    onClick={() => handleKeypadPress("DONE")}
                  >
                    =
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="form-actions">
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="btn btn--primary">
                <Check aria-hidden="true" />
                {mode === "bill" ? "Simpan tagihan" : "Simpan transaksi"}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
