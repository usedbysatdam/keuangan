import {
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Settings,
  Trophy,
  WalletCards,
} from "lucide-react";

export const PRIMARY_NAV = [
  {
    href: "/dashboard",
    label: "Dasbor",
    shortLabel: "Dasbor",
    icon: LayoutDashboard,
    description: "Ringkasan hari ini",
  },
  {
    href: "/finance",
    label: "Keuangan",
    shortLabel: "Keuangan",
    icon: WalletCards,
    description: "Tagihan & transaksi",
  },
  {
    href: "/learning",
    label: "Belajar",
    shortLabel: "Belajar",
    icon: GraduationCap,
    description: "Kursus & kuis",
  },
  {
    href: "/productivity",
    label: "Produktivitas",
    shortLabel: "Tugas",
    icon: ListChecks,
    description: "To-do & jadwal",
  },
  {
    href: "/rewards",
    label: "Hadiah & XP",
    shortLabel: "Hadiah",
    icon: Trophy,
    description: "Pencapaian & koleksi",
  },
];

export const SETTINGS_NAV = {
  href: "/settings",
  label: "Pengaturan",
  shortLabel: "Atur",
  icon: Settings,
  description: "Profil & preferensi",
};

export const MOBILE_NAV = PRIMARY_NAV;

export const NAV_SECTIONS = [
  { title: "Ruang pribadi", items: PRIMARY_NAV.slice(0, 3) },
  { title: "Kebiasaan", items: PRIMARY_NAV.slice(3) },
  { title: "Akun", items: [SETTINGS_NAV] },
];

export function isNavActive(pathname, href) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getPageMeta(pathname = "") {
  const match = [...PRIMARY_NAV, SETTINGS_NAV].find((item) => isNavActive(pathname, item.href));
  return (
    match || {
      href: "/dashboard",
      label: "Dasbor",
      description: "Ruang belajar dan keuangan pribadimu",
    }
  );
}
