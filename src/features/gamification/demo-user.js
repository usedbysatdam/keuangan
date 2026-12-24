/**
 * Demo profile until Supabase Auth + gamification persistence land
 * (Phase 3 and Phase 6). UI reads this single source so numbers stay consistent.
 */
export const DEMO_USER = {
  name: "Raka Pratama",
  shortName: "Raka",
  initials: "RP",
  email: "raka@educrazy.id",
  role: "Mahasiswa · Semester 4",
  level: 7,
  levelTitle: "Pelajar Tekun",
  xp: 1240,
  levelFloor: 1000,
  nextLevelXp: 1500,
  streak: 12,
  bestStreak: 18,
  learningStreak: 5,
  joinedLabel: "Agustus 2026",
};

export function getLevelProgress(user = DEMO_USER) {
  const span = Math.max(user.nextLevelXp - user.levelFloor, 1);
  const gained = Math.max(user.xp - user.levelFloor, 0);
  return {
    percent: Math.min(100, Math.round((gained / span) * 100)),
    remaining: Math.max(user.nextLevelXp - user.xp, 0),
  };
}
