import ModuleRoadmap from "@/components/shared/ModuleRoadmap";

export const metadata = {
  title: "Produktivitas",
  description: "Rencana modul produktivitas EDUCRAZY: tugas, jadwal, dan pengingat Telegram.",
};

export default function ProductivityPage() {
  return (
    <ModuleRoadmap
      eyebrow="Modul produktivitas"
      title="Tugas kuliah dan jadwal harian di satu tempat."
      lead="Rencana modul produktivitas mencakup daftar tugas yang realistis, blok jadwal mingguan, dan pengingat yang datang lewat Telegram—bukan notifikasi yang mengganggu."
      icon="list-checks"
      tile="soft-teal"
      planned={[
        {
          title: "Tugas harian & prioritas",
          text: "Catat tugas kuliah dengan tenggat dan prioritas, lalu tandai selesai untuk menjaga ritme.",
        },
        {
          title: "Jadwal mingguan",
          text: "Susun blok waktu untuk kelas, belajar, dan istirahat agar tidak menumpuk di satu malam.",
        },
        {
          title: "Pengingat via Telegram Bot",
          text: "Pengingat tenggat tugas dan jatuh tempo tagihan dikirim melalui bot Telegram pribadi.",
        },
      ]}
    />
  );
}
