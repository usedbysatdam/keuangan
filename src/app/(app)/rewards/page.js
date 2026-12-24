import ModuleRoadmap from "@/components/shared/ModuleRoadmap";

export const metadata = {
  title: "Hadiah & XP",
  description: "Rencana modul gamifikasi EDUCRAZY: XP, streak, lencana, dan hadiah.",
};

export default function RewardsPage() {
  return (
    <ModuleRoadmap
      eyebrow="Modul gamifikasi"
      title="Kebiasaan sehat yang terasa seperti progres."
      lead="Level, XP, dan streak di dasbor saat ini masih berasal dari profil demo. Nantinya semua angka itu dihitung dari kebiasaan nyata: mencatat transaksi, membayar tagihan tepat waktu, dan menyelesaikan sesi belajar."
      icon="gift"
      tile="soft-orange"
      planned={[
        {
          title: "XP dari kebiasaan nyata",
          text: "Setiap aksi bermakna memberi XP yang transparan, tanpa mekanisme yang membuat boros.",
        },
        {
          title: "Streak & lencana",
          text: "Rekam jejak konsistensi harian dan koleksi lencana untuk pencapaian penting.",
        },
        {
          title: "Hadiah yang membangun",
          text: "Tukar XP dengan fitur tambahan, tema, atau tantangan baru yang mendukung tujuanmu.",
        },
      ]}
      note="Saat ini data keuanganmu sudah aktif dan tersimpan di perangkat ini. XP dan streak akan dihitung dari aktivitas nyata setelah fase gamifikasi selesai."
    />
  );
}
