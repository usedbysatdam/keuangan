import Link from "next/link";
import { Compass, House } from "lucide-react";

export const metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found__card surface-card">
        <span className="app-icon app-icon--lg app-icon--ink not-found__icon" aria-hidden="true">
          <Compass />
        </span>
        <p className="eyebrow">404</p>
        <h1>Halaman ini belum ada di peta.</h1>
        <p>
          Alamat yang kamu buka mungkin salah ketik atau modulnya belum dirilis. Kembali ke dasbor
          untuk melanjutkan.
        </p>
        <div className="not-found__actions">
          <Link href="/dashboard" className="btn btn--primary">
            <House aria-hidden="true" />
            Ke dasbor
          </Link>
          <Link href="/" className="btn btn--ghost">
            Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
