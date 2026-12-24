import Link from "next/link";
import { ArrowRight, Check, Clock, WalletCards } from "lucide-react";
import AppIconTile from "./AppIconTile";

/**
 * Honest roadmap page for modules that are not implemented yet. No fake
 * controls or placeholder numbers: only planned scope and working links.
 */
export default function ModuleRoadmap({
  eyebrow,
  title,
  lead,
  icon,
  tile = "soft-navy",
  planned = [],
  note = "",
}) {
  return (
    <div className="roadmap-page">
      <header className="roadmap-hero surface-card">
        <div className="roadmap-hero__top">
          <AppIconTile icon={icon} variant={tile} size="lg" />
          <span className="pill pill--muted">
            <Clock aria-hidden="true" />
            Tahap berikutnya
          </span>
        </div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="roadmap-hero__lead">{lead}</p>
        <div className="roadmap-hero__actions">
          <Link href="/finance" className="btn btn--primary">
            <WalletCards aria-hidden="true" />
            Buka keuangan (sudah aktif)
          </Link>
          <Link href="/dashboard" className="btn btn--ghost">
            Kembali ke dasbor
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-labelledby="roadmap-planned-heading">
        <div className="section-heading">
          <div>
            <h2 id="roadmap-planned-heading">Yang sedang direncanakan</h2>
            <p>Lingkup ini belum bisa dipakai. Halaman ini tidak memuat tombol palsu.</p>
          </div>
        </div>
        <ol className="roadmap-list">
          {planned.map((item, index) => (
            <li className="roadmap-item surface-card" key={item.title}>
              <span className="roadmap-item__index tabular" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="roadmap-item__copy">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
              <span className="roadmap-item__tag">Rencana</span>
            </li>
          ))}
        </ol>
      </section>

      <aside className="roadmap-note" aria-label="Catatan modul">
        <span className="roadmap-note__icon" aria-hidden="true">
          <Check />
        </span>
        <div>
          <p className="roadmap-note__title">Sudah berjalan di EDUCRAZY</p>
          <p className="roadmap-note__text">
            {note ||
              "Modul keuangan sudah aktif penuh: tagihan, transaksi, anggaran, dan laporan tersimpan otomatis di perangkat ini."}
          </p>
        </div>
      </aside>
    </div>
  );
}
