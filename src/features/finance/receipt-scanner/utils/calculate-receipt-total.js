/**
 * Receipt arithmetic helpers used by the parser, validator, and review UI.
 */

import { roundMoney } from "./normalize-receipt.js";

function finiteOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function normalizeItem(item, index = 0) {
  const quantity = finiteOrNull(item?.quantity);
  const unitPrice = finiteOrNull(item?.unit_price);
  let totalPrice = finiteOrNull(item?.total_price);
  if (totalPrice === null && quantity !== null && unitPrice !== null) {
    totalPrice = roundMoney(quantity * unitPrice);
  }
  return {
    ...item,
    name: String(item?.name ?? item?.item_name ?? "").trim(),
    quantity,
    unit_price: unitPrice,
    total_price: totalPrice,
    uncertain: Boolean(item?.uncertain),
    position: index,
  };
}

export function sumReceiptItems(items = []) {
  let total = 0;
  for (const raw of items) {
    const item = normalizeItem(raw);
    if (item.total_price !== null) {
      total += item.total_price;
    } else if (item.quantity !== null && item.unit_price !== null) {
      total += item.quantity * item.unit_price;
    }
  }
  return roundMoney(total) ?? 0;
}

export function calculateReceiptTotals(receipt = {}) {
  const items = Array.isArray(receipt.items) ? receipt.items.map(normalizeItem) : [];
  const subtotal = finiteOrNull(receipt.subtotal);
  const discount = finiteOrNull(receipt.discount) ?? 0;
  const tax = finiteOrNull(receipt.tax) ?? 0;
  const serviceCharge = finiteOrNull(receipt.service_charge) ?? 0;
  const total = finiteOrNull(receipt.total);
  const itemsTotal = sumReceiptItems(items);

  const expectedSubtotal = subtotal ?? (items.length ? itemsTotal : null);
  const expectedTotal =
    expectedSubtotal === null
      ? null
      : roundMoney(expectedSubtotal - discount + tax + serviceCharge);

  const subtotalDiff =
    subtotal !== null && items.length ? roundMoney(itemsTotal - subtotal) : null;
  const totalDiff =
    total !== null && expectedTotal !== null ? roundMoney(total - expectedTotal) : null;

  const itemChecks = items.map((item, index) => {
    if (item.quantity === null || item.unit_price === null || item.total_price === null) {
      return { index, status: "incomplete", diff: null };
    }
    const expected = roundMoney(item.quantity * item.unit_price);
    const diff = roundMoney(item.total_price - expected);
    return {
      index,
      expected,
      diff,
      status: Math.abs(diff) > 1 ? "mismatch" : "ok",
    };
  });

  const itemsConsistent =
    Array.isArray(receipt.items) === false || receipt.items.length === 0
      ? null
      : itemChecks.every((check) => check.status === "ok");

  return {
    items,
    itemsTotal,
    subtotal,
    discount,
    tax,
    serviceCharge,
    total,
    expectedSubtotal,
    expectedTotal,
    subtotalDiff,
    totalDiff,
    itemChecks,
    itemsConsistent,
    subtotalConsistent: subtotalDiff === null ? null : Math.abs(subtotalDiff) <= 1,
    totalConsistent: totalDiff === null ? null : Math.abs(totalDiff) <= 1,
    usesCalculatedSubtotal: subtotal === null && items.length > 0,
  };
}
