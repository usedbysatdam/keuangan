"use client";

import { useMemo, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import EmptyState from "@/components/shared/EmptyState";
import Modal from "@/components/shared/Modal";
import { useFinance } from "@/features/finance/finance-context";
import { resolveBillType } from "@/features/finance/finance-data";
import { formatDateShort, formatMonthKey, getDueMeta, parseDateKey } from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function buildCalendarCells(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const mondayIndex = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells = Array.from({ length: mondayIndex }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${monthKey}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function CalendarModal({ open, onClose, bills, calendarMonth }) {
  const { todayKey } = useFinance();
  // Selection is scoped to one open session and month, so reopening the calendar
  // starts from "all bills" without a reset effect.
  const viewKey = `${open ? "open" : "closed"}|${calendarMonth}`;
  const [selection, setSelection] = useState({ key: viewKey, day: null });
  const selectedDay = selection.key === viewKey ? selection.day : null;
  const setSelectedDay = (day) => setSelection({ key: viewKey, day });

  const billsByDate = useMemo(() => {
    const map = new Map();
    for (const bill of bills) {
      const list = map.get(bill.dueDate) || [];
      list.push(bill);
      map.set(bill.dueDate, list);
    }
    return map;
  }, [bills]);

  const cells = useMemo(() => buildCalendarCells(calendarMonth), [calendarMonth]);

  const sortedBills = useMemo(
    () =>
      [...bills].sort((a, b) => {
        const paidOrder = Number(a.paid) - Number(b.paid);
        if (paidOrder !== 0) return paidOrder;
        return a.dueDate.localeCompare(b.dueDate);
      }),
    [bills]
  );

  const visibleBills = selectedDay
    ? sortedBills.filter((bill) => bill.dueDate === selectedDay)
    : sortedBills;

  const selectedDateLabel = selectedDay
    ? formatDateShort(selectedDay)
    : `Semua jadwal · ${formatMonthKey(calendarMonth, { long: true })}`;

  return (
    <Modal open={open} onClose={onClose} labelledBy="calendar-modal-title" size="lg">
      <div className="modal-body">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Jadwal pembayaran</p>
            <h2 id="calendar-modal-title">Kalender jatuh tempo</h2>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--surface"
            onClick={onClose}
            aria-label="Tutup kalender"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="calendar-layout">
          <section className="calendar-card" aria-label={`Kalender ${formatMonthKey(calendarMonth, { long: true })}`}>
            <div className="calendar-card__head">
              <h3>{formatMonthKey(calendarMonth, { long: true })}</h3>
              <span className="calendar-card__count">{bills.length} tagihan</span>
            </div>

            <div className="calendar-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="calendar-grid">
              {cells.map((dateKey, index) => {
                if (!dateKey) {
                  return <span className="cal-day cal-day--empty" key={`empty-${index}`} aria-hidden="true" />;
                }
                const dayBills = billsByDate.get(dateKey) || [];
                const dayNumber = parseDateKey(dateKey).getDate();
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDay;
                const hasBills = dayBills.length > 0;
                const className = `cal-day${isToday ? " is-today" : ""}${
                  isSelected ? " is-selected" : ""
                }${hasBills ? " has-bills" : ""}`;

                if (!hasBills) {
                  return (
                    <span className={className} key={dateKey} aria-current={isToday ? "date" : undefined}>
                      <span className="cal-day__number tabular">{dayNumber}</span>
                    </span>
                  );
                }

                return (
                  <button
                    type="button"
                    className={className}
                    key={dateKey}
                    onClick={() => setSelectedDay(isSelected ? null : dateKey)}
                    aria-pressed={isSelected}
                    aria-label={`Tanggal ${dayNumber}, ${dayBills.length} tagihan jatuh tempo`}
                    title={dayBills
                      .map((bill) => `${bill.name} · ${formatRupiah(bill.amount)}`)
                      .join("\n")}
                  >
                    <span className="cal-day__number tabular">{dayNumber}</span>
                    <span className="cal-day__dots" aria-hidden="true">
                      {dayBills.slice(0, 3).map((bill) => (
                        <i key={bill.id} className={`cal-dot cal-dot--${bill.tone}${bill.paid ? " is-paid" : ""}`} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="calendar-legend">
              <span>
                <i className="cal-dot cal-dot--sky" aria-hidden="true" /> Ada jatuh tempo
              </span>
              <span>
                <i className="calendar-legend__today" aria-hidden="true" /> Hari ini
              </span>
            </div>
          </section>

          <section className="calendar-list" aria-label="Daftar jatuh tempo">
            <div className="calendar-list__head">
              <h3>{selectedDateLabel}</h3>
              {selectedDay ? (
                <button type="button" className="text-link" onClick={() => setSelectedDay(null)}>
                  Tampilkan semua
                </button>
              ) : null}
            </div>

            {visibleBills.length > 0 ? (
              <ul className="cal-bill-list">
                {visibleBills.map((bill) => {
                  const type = resolveBillType(bill.typeId);
                  const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
                  const date = parseDateKey(bill.dueDate);
                  return (
                    <li className="cal-bill" key={bill.id}>
                      <span className="cal-bill__date" aria-hidden="true">
                        <strong className="tabular">{date.getDate()}</strong>
                        <small>{MONTHS_SHORT[date.getMonth()]}</small>
                      </span>
                      <AppIconTile
                        icon={bill.icon || type.icon}
                        variant={bill.iconVariant || type.iconVariant}
                        size="sm"
                      />
                      <div className="cal-bill__info">
                        <strong>{bill.name}</strong>
                        <small>{bill.category || type.label}</small>
                      </div>
                      <div className="cal-bill__right">
                        <strong className="tabular">{formatRupiah(bill.amount)}</strong>
                        <span className={`cal-bill__status${bill.paid ? " is-paid" : ""}`}>
                          {due.label}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="Tidak ada tagihan"
                description="Belum ada jatuh tempo pada periode yang sedang dilihat."
                compact
              />
            )}
          </section>
        </div>
      </div>
    </Modal>
  );
}
