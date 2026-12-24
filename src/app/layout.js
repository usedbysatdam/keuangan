import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata = {
  title: {
    default: "EDUCRAZY — Belajar, atur keuangan, raih reward",
    template: "%s · EDUCRAZY",
  },
  description:
    "Ruang pribadi untuk pelajar: kelola tagihan dan arus kas, rencanakan belajar, dan kumpulkan XP untuk kebiasaan yang lebih sehat.",
  applicationName: "EDUCRAZY",
  keywords: ["keuangan pelajar", "edukasi", "tagihan", "produktivitas", "gamifikasi"],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f7f8",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
