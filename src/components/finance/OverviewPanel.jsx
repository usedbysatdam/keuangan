"use client";

import { Plus, ReceiptText } from "lucide-react";
import SummaryCard from "./SummaryCard";
import BillStack from "./BillStack";
import EmptyState from "@/components/shared/EmptyState";

export default function OverviewPanel({
  summary,
  bills,
  todayKey,
  compact,
  hidden,
  onToggleHidden,
  onTogglePaid,
  onOpenAdd,
  onOpenScan,
}) {
  return (
    <div className="finance-panel">
      <SummaryCard
        summary={summary}
        hidden={hidden}
        onToggleHidden={onToggleHidden}
        onOpenScan={onOpenScan}
      />

      <section className="bill-section" aria-label="Daftar tagihan">
        {bills.length > 0 ? (
          <>
            <BillStack
              bills={bills}
              todayKey={todayKey}
              compact={compact}
              hidden={hidden}
              onTogglePaid={onTogglePaid}
            />
            <p className="bill-section__hint">
              Ketuk kartu untuk membuka atau menumpuknya kembali. Ketuk lencana waktu untuk menandai lunas.
            </p>
          </>
        ) : (
          <div className="surface-card">
            <EmptyState
              icon={ReceiptText}
              title="Belum ada tagihan di periode ini"
              description="Tambahkan tagihan rutin agar sisa pembayaran dan pengingatnya tercatat rapi."
              action={{ label: "Tambah tagihan", icon: Plus, onClick: () => onOpenAdd("bill") }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
