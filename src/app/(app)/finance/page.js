import FinancePageClient from "@/components/finance/FinancePageClient";

export const metadata = {
  title: "Keuangan",
  description:
    "Kelola tagihan, transaksi, anggaran, dan laporan keuangan pribadimu dalam satu tampilan.",
};

export default function FinancePage() {
  return <FinancePageClient />;
}
