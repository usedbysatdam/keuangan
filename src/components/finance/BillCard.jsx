"use client";

import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import AppIconTile, { APP_ICON_MAP } from "@/components/shared/AppIconTile";
import { BILL_TONE_CLASS, resolveBillType } from "@/features/finance/finance-data";
import { getBillCardDetails, getBillMonogram } from "@/features/finance/bill-card-details";
import { formatCommaNumber } from "@/lib/utils/currency";
import { formatDateShort, getDueMeta } from "@/lib/utils/date";

export default function BillCard({
  bill,
  todayKey,
  compact = false,
  hidden = false,
  expanded = false,
  onToggleExpand,
  onTogglePaid,
  tooltip = true,
  index = 0,
  onDelete,
}) {
  const type = resolveBillType(bill.typeId);
  const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
  const toneClass = BILL_TONE_CLASS[bill.tone] || BILL_TONE_CLASS.charcoal;
  const statusLabel = bill.paid
    ? `${bill.name} sudah lunas. Tandai belum lunas.`
    : `Tandai ${bill.name} lunas. ${due.label}.`;
  const category = bill.category || type.label;
  const details = getBillCardDetails(bill);
  const monogram = getBillMonogram(bill.name);
  const MotifIcon = APP_ICON_MAP[type.icon] || APP_ICON_MAP["receipt-text"];

  return (
    <motion.article
      className={`bill-card ${toneClass} bill-card--pat-${details.pattern}${
        compact ? " bill-card--compact" : ""
      }${bill.paid ? " is-paid" : ""}${expanded ? " is-expanded" : ""}`}
      style={{ zIndex: index + 1 }}
      whileHover={compact ? { y: -2 } : { y: -3 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: "spring", stiffness: 360, damping: 28, mass: 0.8 }}
      onClick={(event) => {
        if (event.target.closest("button")) return;
        onToggleExpand?.(bill.id);
      }}
      aria-label={`${bill.name}, ${category}, Rp${formatCommaNumber(bill.amount)}, ${due.label}`}
    >
      {!compact ? (
        <span className="bill-card__motif" aria-hidden="true">
          <MotifIcon strokeWidth={1.15} />
        </span>
      ) : null}

      <div className="bill-card__main">
        <AppIconTile
          icon={bill.icon || type.icon}
          variant={bill.iconVariant || type.iconVariant}
          size="md"
          className="bill-card__icon"
        />

        <div className="bill-card__info">
          <h3 className="bill-card__name">{bill.name}</h3>
          <p className="bill-card__category">{category}</p>
        </div>

        <div className="bill-card__right">
          <p className="bill-card__amount tabular">
            {hidden ? "••••••" : formatCommaNumber(bill.amount)}
          </p>
          <div className="bill-card__actions">
            <button
              type="button"
              className={`bill-card__status${bill.paid ? " is-paid" : ""}${
                due.overdue ? " is-overdue" : ""
              }`}
              onClick={() => onTogglePaid?.(bill)}
              aria-label={statusLabel}
              title={tooltip ? statusLabel : undefined}
            >
              {due.label}
            </button>
            {onDelete ? (
              <button
                type="button"
                className="bill-card__delete"
                onClick={() => {
                  if (window.confirm(`Hapus tagihan ${bill.name}?`)) {
                    onDelete(bill);
                  }
                }}
                aria-label={`Hapus ${bill.name}`}
                title={`Hapus ${bill.name}`}
              >
                <Trash2 aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {!compact ? (
        <>
          <div className="bill-card__details" aria-hidden="true">
            <div className="bill-card__meta bill-card__meta--primary">
              <small>{details.label}</small>
              <strong className="tabular">{details.value}</strong>
            </div>
            <span className="bill-card__stamp">
              <b>{monogram}</b>
              <small>Tagihan</small>
            </span>
          </div>

          <div className="bill-card__fields" aria-hidden="true">
            <div className="bill-card__meta">
              <small>{details.metaLabel}</small>
              <strong>{details.metaValue}</strong>
            </div>
            <div className="bill-card__meta bill-card__meta--due">
              <small>Jatuh tempo</small>
              <strong className="tabular">{formatDateShort(bill.dueDate)}</strong>
            </div>
          </div>

          <div className="bill-card__drawer" aria-hidden={!expanded}>
            <span>{bill.paid ? "Pembayaran sudah tercatat" : "Tandai lunas setelah membayar"}</span>
            {bill.note ? <span>· {bill.note}</span> : null}
            <button
              type="button"
              className="bill-card__drawer-btn"
              tabIndex={expanded ? 0 : -1}
              onClick={() => onTogglePaid?.(bill)}
            >
              {bill.paid ? "Batalkan lunas" : "Tandai lunas"}
            </button>
          </div>
        </>
      ) : null}
    </motion.article>
  );
}
