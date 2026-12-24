import ModuleRoadmap from "@/components/shared/ModuleRoadmap";

export const metadata = {
  title: "Belajar",
  description: "Rencana modul belajar EDUCRAZY: materi singkat, kuis, dan target mingguan.",
};

export default function LearningPage() {
  return (
    <ModuleRoadmap
      eyebrow="Modul belajar"
      title="Belajar terarah, bukan tumpukan materi."
      lead="EDUCRAZY menyiapkan jalur belajar singkat seputar literasi keuangan, manajemen waktu, dan keterampilan kuliah. Setiap sesi dirancang selesai dalam 10–15 menit."
      icon="graduation-cap"
      tile="soft-blue"
      planned={[
        {
          title: "Jalur belajar terkurasi",
          text: "Materi disusun bertahap dari dasar sampai studi kasus, dengan penanda selesai per sesi.",
        },
        {
          title: "Kuis & pengulangan",
          text: "Kuis pendek setelah tiap materi, lalu soal diulang secara berkala agar konsepnya menempel.",
        },
        {
          title: "Target belajar mingguan",
          text: "Target realistis yang terhubung ke XP dan streak, tanpa mengorbankan waktu istirahat.",
        },
      ]}
    />
  );
}
