"use client";

import { useState } from "react";
import BillCard from "./BillCard";

export default function BillStack({
  bills,
  todayKey,
  compact = false,
  hidden = false,
  onTogglePaid,
  className = "",
}) {
  const [expandedId, setExpandedId] = useState(null);

  if (!bills.length) return null;
  return (
    <div className={`bill-stack${compact ? " bill-stack--compact" : " bill-stack--wallet"} ${className}`.trim()}>
      {bills.map((bill, index) => (
        <BillCard
          key={bill.id}
          bill={bill}
          todayKey={todayKey}
          compact={compact}
          hidden={hidden}
          expanded={expandedId === bill.id}
          onToggleExpand={(id) => setExpandedId((cur) => (cur === id ? null : id))}
          index={index}
          onTogglePaid={onTogglePaid}
        />
      ))}
    </div>
  );
}
