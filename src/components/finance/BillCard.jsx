"use client";

import { motion } from "framer-motion";
import AppIconTile from "@/components/shared/AppIconTile";
import { BILL_TONE_CLASS, resolveBillType } from "@/features/finance/finance-data";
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
}) {
  const type = resolveBillType(bill.typeId);
  const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
  const toneClass = BILL_TONE_CLASS[bill.tone] || BILL_TONE_CLASS.charcoal;
  const statusLabel = bill.paid
    ? `${bill.name} sudah lunas. Tandai belum lunas.`
    : `Tandai ${bill.name} lunas. ${due.label}.`;

  return (
    <motion.article
      layout="position"
      className={`bill-card ${toneClass}${compact ? " bill-card--compact" : ""}${
        bill.paid ? " is-paid" : ""
      }${expanded ? " is-expanded" : ""}`}
      style={{ zIndex: index + 1 }}
      whileHover={compact ? { y: -2 } : { y: -8 }}
      whileTap={{ scale: 0.992 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      onClick={(event) => {
        if (event.target.closest("button")) return;
        onToggleExpand?.(bill.id);
      }}
      aria-label={`${bill.name}, ${bill.category}, Rp${formatCommaNumber(bill.amount)}, ${due.label}`}
    >
      <div className="bill-card__main">
        <AppIconTile
          icon={bill.icon || type.icon}
          variant={bill.iconVariant || type.iconVariant}
          size="md"
          className="bill-card__icon"
        />

        <div className="bill-card__info">
          <h3 className="bill-card__name">{bill.name}</h3>
          <p className="bill-card__category">{bill.category || type.label}</p>
        </div>

        <div className="bill-card__right">
          <p className="bill-card__amount tabular">
            {hidden ? "••••••" : formatCommaNumber(bill.amount)}
          </p>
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
        </div>
      </div>

      {expanded && !compact ? (
        <div className="bill-card__drawer">
          <span>Jatuh tempo {formatDateShort(bill.dueDate)}</span>
          {bill.note ? <span>· {bill.note}</span> : null}
          <button
            type="button"
            className="bill-card__drawer-btn"
            onClick={() => onTogglePaid?.(bill)}
          >
            {bill.paid ? "Batalkan lunas" : "Tandai lunas"}
          </button>
        </div>
      ) : null}
    </motion.article>
  );
}
