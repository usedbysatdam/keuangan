import LearningPageClient from "@/components/learning/LearningPageClient";
import { toDateKey } from "@/lib/utils/date";

export const metadata = {
  title: "Belajar",
  description:
    "Modul belajar EDUCRAZY: jalur terkurasi, kuis dengan ulangan berkala, dan target mingguan yang terhubung ke XP dan streak.",
};

export default function LearningPage() {
  const todayKey = toDateKey(new Date());
  return <LearningPageClient todayKey={todayKey} />;
}
