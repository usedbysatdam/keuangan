import { createInitialFinanceState } from "@/features/finance/finance-seed";
import { FinanceProvider } from "@/features/finance/finance-context";
import { ToastProvider } from "@/components/shared/Toast";
import AppShell from "@/components/layout/AppShell";
import { toDateKey } from "@/lib/utils/date";

// Demo seed is generated per-request around today's date so due badges stay
// accurate. Phase 3 replaces this with Supabase-backed data per user.
export const dynamic = "force-dynamic";

export default function AppLayout({ children }) {
  const todayKey = toDateKey(new Date());
  const initialState = createInitialFinanceState(todayKey);

  return (
    <ToastProvider>
      <FinanceProvider initialState={initialState} todayKey={todayKey}>
        <AppShell>{children}</AppShell>
      </FinanceProvider>
    </ToastProvider>
  );
}
