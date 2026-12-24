import {
  addDays,
  clampDateToMonth,
  getMonthKey,
  shiftMonthKey,
  toDateKey,
} from "@/lib/utils/date";
import { BILL_TYPES, TRANSACTION_CATEGORIES } from "./finance-data";

const pad = (value) => String(value).padStart(2, "0");

function monthDate(monthKey, day) {
  return `${monthKey}-${pad(day)}`;
}

/**
 * Build the local demo dataset around today's date. Amounts follow the visual
 * reference: Rp1.703.000 total, Rp51.000 paid, Rp1.652.000 remaining (3%).
 */
export function createInitialFinanceState(todayKey = toDateKey()) {
  const period = getMonthKey(todayKey);
  const prevPeriod = shiftMonthKey(period, -1);
  const nextPeriod = shiftMonthKey(period, 1);

  const transactions = [];
  const bills = [];

  const makeBill = (spec, billPeriod, dueDate, paidDate = null) => {
    const type = BILL_TYPES[spec.typeId] || BILL_TYPES.lainnya;
    const bill = {
      id: spec.id,
      name: spec.name,
      typeId: spec.typeId,
      category: spec.category ?? type.label,
      categoryId: type.budgetId,
      amount: Number(spec.amount),
      dueDate,
      period: billPeriod,
      paid: Boolean(paidDate),
      paidAt: paidDate,
      tone: spec.tone ?? type.tone,
      icon: spec.icon ?? type.icon,
      iconVariant: spec.iconVariant ?? type.iconVariant,
      note: spec.note ?? "",
      transactionId: null,
    };

    if (paidDate) {
      const txId = `tx_${bill.id}`;
      bill.transactionId = txId;
      transactions.push({
        id: txId,
        name: bill.name,
        amount: bill.amount,
        type: "expense",
        categoryId: bill.categoryId,
        categoryLabel: bill.category,
        icon: bill.icon,
        tile: bill.iconVariant,
        date: paidDate,
        note: "Pembayaran tagihan",
        billId: bill.id,
      });
    }

    bills.push(bill);
    return bill;
  };

  /* ----------------------------- Current period ----------------------------- */
  const currentSpecs = [
    {
      id: "bill_bpjs",
      name: "BPJS Kesehatan",
      typeId: "kesehatan",
      amount: 450000,
      offset: 3,
      tone: "green",
      icon: "brand-bpjs",
      iconVariant: "white-green",
    },
    {
      id: "bill_netflix",
      name: "Netflix",
      typeId: "langganan",
      amount: 186000,
      offset: 11,
      tone: "red",
      icon: "brand-netflix",
      iconVariant: "black-red",
    },
    {
      id: "bill_xl",
      name: "Paket Data XL",
      typeId: "internet",
      amount: 100000,
      offset: 13,
      tone: "blue",
      icon: "brand-xl",
      iconVariant: "white-blue",
    },
    {
      id: "bill_indihome",
      name: "IndiHome",
      typeId: "internet",
      amount: 274000,
      offset: 13,
      category: "Internet",
      tone: "orange",
      icon: "brand-indihome",
      iconVariant: "coral",
    },
    {
      id: "bill_pln",
      name: "Listrik PLN",
      typeId: "listrik",
      amount: 228000,
      offset: 13,
      category: "Rumah Tangga",
      tone: "sky",
      icon: "brand-pln",
      iconVariant: "blue",
    },
    {
      id: "bill_canva",
      name: "Canva",
      typeId: "langganan",
      amount: 95000,
      offset: 13,
      category: "Langganan",
      tone: "teal",
      icon: "brand-canva",
      iconVariant: "teal",
    },
    {
      id: "bill_apple",
      name: "Apple One",
      typeId: "langganan",
      amount: 319000,
      offset: 18,
      category: "Langganan",
      tone: "dark",
      icon: "brand-apple",
      iconVariant: "black-white",
    },
    {
      id: "bill_gas",
      name: "Gas LPG",
      typeId: "rumah",
      amount: 23000,
      offset: -1,
      category: "Rumah Tangga",
      tone: "charcoal",
      icon: "house",
      iconVariant: "dark-blue",
    },
    {
      id: "bill_telur",
      name: "Telur 1 Kg",
      typeId: "rumah",
      amount: 28000,
      offset: 4,
      category: "Rumah Tangga",
      tone: "charcoal",
      icon: "house",
      iconVariant: "dark-blue",
    },
  ];

  for (const spec of currentSpecs) {
    const dueDate = addDays(todayKey, spec.offset);
    const isPaid = spec.id === "bill_gas" || spec.id === "bill_telur";
    let paidDate = null;
    if (isPaid) {
      const paidDaysBack = spec.id === "bill_gas" ? 1 : 2;
      paidDate = clampDateToMonth(addDays(todayKey, -paidDaysBack), period);
    }
    makeBill(spec, period, dueDate, paidDate);
  }

  /* ------------------------------- Current cash flow ------------------------------ */
  const inCurrentMonth = (daysBack) =>
    clampDateToMonth(addDays(todayKey, -daysBack), period);

  const currentTx = [
    {
      id: "tx_salary",
      name: "Gaji part-time",
      amount: 850000,
      type: "income",
      categoryId: "pemasukan",
      categoryLabel: "Gaji",
      icon: "wallet",
      tile: "soft-green",
      date: inCurrentMonth(7),
      note: "Shift akhir pekan",
    },
    {
      id: "tx_scholarship",
      name: "Beasiswa prestasi",
      amount: 500000,
      type: "income",
      categoryId: "pemasukan",
      categoryLabel: "Beasiswa",
      icon: "award",
      tile: "soft-blue",
      date: inCurrentMonth(3),
      note: "Tahap 1",
    },
    {
      id: "tx_lunch",
      name: "Makan siang",
      amount: 25000,
      type: "expense",
      categoryId: "makan",
      categoryLabel: "Makan & Minuman",
      date: inCurrentMonth(0),
      note: "Warteg kampus",
    },
    {
      id: "tx_coffee",
      name: "Kopi susu",
      amount: 22000,
      type: "expense",
      categoryId: "makan",
      categoryLabel: "Makan & Minuman",
      date: inCurrentMonth(0),
      note: "Belajar bareng",
    },
    {
      id: "tx_dinner",
      name: "Makan malam",
      amount: 32000,
      type: "expense",
      categoryId: "makan",
      categoryLabel: "Makan & Minuman",
      date: inCurrentMonth(1),
    },
    {
      id: "tx_gojek",
      name: "Gojek ke kampus",
      amount: 18000,
      type: "expense",
      categoryId: "transport",
      categoryLabel: "Transportasi",
      date: inCurrentMonth(1),
    },
    {
      id: "tx_krl",
      name: "KRL Commuter",
      amount: 6000,
      type: "expense",
      categoryId: "transport",
      categoryLabel: "Transportasi",
      date: inCurrentMonth(2),
    },
    {
      id: "tx_tokopedia",
      name: "Belanja bulanan",
      amount: 128000,
      type: "expense",
      categoryId: "belanja",
      categoryLabel: "Belanja",
      date: inCurrentMonth(3),
      note: "Tokopedia",
    },
    {
      id: "tx_books",
      name: "Buku catatan & pulpen",
      amount: 89000,
      type: "expense",
      categoryId: "pendidikan",
      categoryLabel: "Pendidikan",
      date: inCurrentMonth(4),
      note: "Toko buku kampus",
    },
    {
      id: "tx_cinema",
      name: "Nonton bioskop",
      amount: 50000,
      type: "expense",
      categoryId: "hiburan",
      categoryLabel: "Hiburan",
      date: inCurrentMonth(6),
      note: "Nonton bareng",
    },
    {
      id: "tx_spotify",
      name: "Spotify Premium",
      amount: 55000,
      type: "expense",
      categoryId: "hiburan",
      categoryLabel: "Hiburan",
      date: inCurrentMonth(8),
    },
    {
      id: "tx_data",
      name: "Kuota tambahan",
      amount: 30000,
      type: "expense",
      categoryId: "tagihan",
      categoryLabel: "Tagihan & Utilitas",
      date: inCurrentMonth(9),
    },
  ];

  for (const tx of currentTx) {
    const category = TRANSACTION_CATEGORIES[tx.categoryId];
    transactions.push({
      ...tx,
      icon: tx.icon ?? category?.icon ?? "wallet",
      tile: tx.tile ?? category?.tile ?? "soft-navy",
    });
  }

  /* ------------------------------- Previous period ------------------------------ */
  const prevBills = [
    { id: "bill_prev_bpjs", name: "BPJS Kesehatan", typeId: "kesehatan", amount: 450000, day: 5 },
    {
      id: "bill_prev_netflix",
      name: "Netflix",
      typeId: "langganan",
      amount: 186000,
      day: 8,
      icon: "play",
      iconVariant: "black-red",
    },
    {
      id: "bill_prev_indihome",
      name: "IndiHome",
      typeId: "internet",
      amount: 274000,
      day: 10,
      category: "Internet",
      tone: "orange",
      icon: "wifi",
      iconVariant: "coral",
    },
    {
      id: "bill_prev_pln",
      name: "Listrik PLN",
      typeId: "listrik",
      amount: 228000,
      day: 12,
      category: "Rumah Tangga",
      tone: "sky",
      icon: "zap",
      iconVariant: "blue",
    },
    {
      id: "bill_prev_canva",
      name: "Canva",
      typeId: "langganan",
      amount: 95000,
      day: 15,
      tone: "teal",
      icon: "pen-tool",
      iconVariant: "teal",
    },
  ];

  for (const spec of prevBills) {
    const dueDate = monthDate(prevPeriod, spec.day);
    makeBill(spec, prevPeriod, dueDate, dueDate);
  }

  /* -------------------------------- Next period -------------------------------- */
  const nextBills = [
    { id: "bill_next_kos", name: "Internet Kos", typeId: "internet", amount: 150000, day: 3 },
    { id: "bill_next_pln", name: "Listrik PLN", typeId: "listrik", amount: 240000, day: 5 },
    { id: "bill_next_bpjs", name: "BPJS Kesehatan", typeId: "kesehatan", amount: 450000, day: 7 },
    { id: "bill_next_netflix", name: "Netflix", typeId: "langganan", amount: 186000, day: 10 },
    { id: "bill_next_canva", name: "Canva", typeId: "langganan", amount: 95000, day: 12 },
    { id: "bill_next_indihome", name: "IndiHome", typeId: "internet", amount: 285000, day: 15 },
  ];

  for (const spec of nextBills) {
    const dueDate = monthDate(nextPeriod, spec.day);
    makeBill(spec, nextPeriod, dueDate, null);
  }

  /* ---------------------------------- Budgets ---------------------------------- */
  const budgets = [
    { id: "budget_makan", categoryId: "makan", amount: 600000 },
    { id: "budget_transport", categoryId: "transport", amount: 300000 },
    { id: "budget_hiburan", categoryId: "hiburan", amount: 500000 },
    { id: "budget_belanja", categoryId: "belanja", amount: 400000 },
    { id: "budget_pendidikan", categoryId: "pendidikan", amount: 300000 },
    { id: "budget_kesehatan", categoryId: "kesehatan", amount: 500000 },
    { id: "budget_tagihan", categoryId: "tagihan", amount: 600000 },
  ];

  // Stable ordering: newest transaction first, preserving insertion order for ties.
  transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return {
    version: 2,
    bills,
    transactions,
    budgets,
  };
}
