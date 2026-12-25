import { addDays, diffInDays, getWeekRange } from "@/lib/utils/date";
import {
  ALL_SESSIONS,
  LEARNING_XP,
  REVIEW_INTERVALS,
  SESSION_MAP,
  WEEKLY_TARGET_OPTIONS,
} from "./learning-data";

export function createInitialLearningState() {
  return {
    version: 1,
    completedSessions: {},
    quizResults: {},
    reviews: {},
    weeklyTarget: 3,
    activity: {},
    weeklyBonus: {},
  };
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function sanitizeLearningState(value) {
  if (!isPlainObject(value)) return null;
  const base = createInitialLearningState();
  const target = Number(value.weeklyTarget);

  const activity = {};
  if (isPlainObject(value.activity)) {
    for (const [key, entry] of Object.entries(value.activity)) {
      if (!isPlainObject(entry)) continue;
      activity[key] = {
        xp: Math.max(0, Number(entry.xp) || 0),
        sessions: Math.max(0, Number(entry.sessions) || 0),
        quizzes: Math.max(0, Number(entry.quizzes) || 0),
        reviews: Math.max(0, Number(entry.reviews) || 0),
      };
    }
  }

  const completedSessions = {};
  if (isPlainObject(value.completedSessions)) {
    for (const [id, entry] of Object.entries(value.completedSessions)) {
      if (!SESSION_MAP[id] || !isPlainObject(entry) || !entry.completedAt) continue;
      completedSessions[id] = { completedAt: String(entry.completedAt) };
    }
  }

  const quizResults = {};
  if (isPlainObject(value.quizResults)) {
    for (const [id, entry] of Object.entries(value.quizResults)) {
      if (!SESSION_MAP[id] || !isPlainObject(entry)) continue;
      quizResults[id] = {
        correct: Math.max(0, Number(entry.correct) || 0),
        total: Math.max(1, Number(entry.total) || SESSION_MAP[id].quiz.length),
        completedAt: String(entry.completedAt || ""),
      };
    }
  }

  const reviews = {};
  if (isPlainObject(value.reviews)) {
    for (const [id, entry] of Object.entries(value.reviews)) {
      if (!SESSION_MAP[id] || !isPlainObject(entry) || !entry.dueDate) continue;
      reviews[id] = {
        stage: Math.min(
          REVIEW_INTERVALS.length - 1,
          Math.max(0, Number(entry.stage) || 0)
        ),
        dueDate: String(entry.dueDate),
        lastReviewedAt: entry.lastReviewedAt ? String(entry.lastReviewedAt) : null,
        lastCorrect:
          entry.lastCorrect === null || entry.lastCorrect === undefined
            ? null
            : Math.max(0, Number(entry.lastCorrect) || 0),
      };
    }
  }

  const weeklyBonus = {};
  if (isPlainObject(value.weeklyBonus)) {
    for (const [weekKey, done] of Object.entries(value.weeklyBonus)) {
      if (done) weeklyBonus[weekKey] = true;
    }
  }

  return {
    ...base,
    completedSessions,
    quizResults,
    reviews,
    weeklyTarget: WEEKLY_TARGET_OPTIONS.includes(target) ? target : base.weeklyTarget,
    activity,
    weeklyBonus,
  };
}

function addActivity(state, todayKey, xp, counts = {}) {
  const current = state.activity[todayKey] || {
    xp: 0,
    sessions: 0,
    quizzes: 0,
    reviews: 0,
  };
  return {
    ...state,
    activity: {
      ...state.activity,
      [todayKey]: {
        xp: current.xp + xp,
        sessions: current.sessions + (counts.sessions || 0),
        quizzes: current.quizzes + (counts.quizzes || 0),
        reviews: current.reviews + (counts.reviews || 0),
      },
    },
  };
}

export function countWeekSessions(state, todayKey) {
  const { start, end } = getWeekRange(todayKey);
  return Object.values(state.completedSessions).filter(
    (entry) => entry.completedAt >= start && entry.completedAt <= end
  ).length;
}

function applyWeeklyBonus(state, todayKey) {
  const week = getWeekRange(todayKey);
  const completed = countWeekSessions(state, todayKey);
  if (completed < state.weeklyTarget || state.weeklyBonus[week.start]) {
    return { state, awardedXp: 0, weeklyBonus: false };
  }
  let next = {
    ...state,
    weeklyBonus: { ...state.weeklyBonus, [week.start]: true },
  };
  next = addActivity(next, todayKey, LEARNING_XP.weeklyBonus);
  return { state: next, awardedXp: LEARNING_XP.weeklyBonus, weeklyBonus: true };
}

export function completeSession(state, sessionId, todayKey) {
  if (!SESSION_MAP[sessionId] || state.completedSessions[sessionId]) {
    return { state, awardedXp: 0, weeklyBonus: false };
  }
  let next = {
    ...state,
    completedSessions: {
      ...state.completedSessions,
      [sessionId]: { completedAt: todayKey },
    },
  };
  next = addActivity(next, todayKey, LEARNING_XP.session, { sessions: 1 });
  const bonus = applyWeeklyBonus(next, todayKey);
  return {
    state: bonus.state,
    awardedXp: LEARNING_XP.session + bonus.awardedXp,
    weeklyBonus: bonus.weeklyBonus,
  };
}

export function recordQuizResult(state, sessionId, correct, total, todayKey) {
  if (!SESSION_MAP[sessionId] || state.quizResults[sessionId]) {
    return { state, awardedXp: 0 };
  }
  const xp = correct * LEARNING_XP.quizCorrect;
  let next = {
    ...state,
    quizResults: {
      ...state.quizResults,
      [sessionId]: { correct, total, completedAt: todayKey },
    },
    reviews: state.reviews[sessionId]
      ? state.reviews
      : {
          ...state.reviews,
          [sessionId]: {
            stage: 0,
            dueDate: addDays(todayKey, REVIEW_INTERVALS[0]),
            lastReviewedAt: null,
            lastCorrect: null,
          },
        },
  };
  next = addActivity(next, todayKey, xp, { quizzes: 1 });
  return { state: next, awardedXp: xp };
}

export function recordReview(state, sessionId, correct, total, todayKey) {
  if (!SESSION_MAP[sessionId]) return { state, awardedXp: 0, passed: false };
  const current = state.reviews[sessionId] || {
    stage: 0,
    dueDate: todayKey,
    lastReviewedAt: null,
    lastCorrect: null,
  };
  const passed = total > 0 && correct / total >= 2 / 3;
  const nextStage = passed
    ? Math.min(current.stage + 1, REVIEW_INTERVALS.length - 1)
    : 0;
  const interval = REVIEW_INTERVALS[nextStage];
  const dueDate = addDays(todayKey, interval);
  const xp = correct * LEARNING_XP.reviewCorrect;
  let next = {
    ...state,
    reviews: {
      ...state.reviews,
      [sessionId]: {
        stage: nextStage,
        dueDate,
        lastReviewedAt: todayKey,
        lastCorrect: correct,
      },
    },
  };
  next = addActivity(next, todayKey, xp, { reviews: 1 });
  return { state: next, awardedXp: xp, passed, nextStage, dueDate, interval };
}

export function setWeeklyTarget(state, target, todayKey) {
  const nextTarget = WEEKLY_TARGET_OPTIONS.includes(Number(target))
    ? Number(target)
    : state.weeklyTarget;
  if (nextTarget === state.weeklyTarget) {
    return { state, awardedXp: 0, weeklyBonus: false };
  }
  const next = { ...state, weeklyTarget: nextTarget };
  const bonus = applyWeeklyBonus(next, todayKey);
  return { state: bonus.state, awardedXp: bonus.awardedXp, weeklyBonus: bonus.weeklyBonus };
}

export function getWeekStats(state, todayKey) {
  const week = getWeekRange(todayKey);
  const completed = countWeekSessions(state, todayKey);
  const target = state.weeklyTarget;
  return {
    week,
    completed,
    target,
    remaining: Math.max(target - completed, 0),
    percent: Math.min(100, Math.round((completed / Math.max(target, 1)) * 100)),
  };
}

export function getTotalXp(state) {
  return Object.values(state.activity).reduce((sum, entry) => sum + (entry.xp || 0), 0);
}

export function getLearningStreak(state, todayKey) {
  let cursor = todayKey;
  const todayEntry = state.activity[cursor];
  if (!todayEntry || !(todayEntry.xp > 0)) {
    cursor = addDays(todayKey, -1);
  }
  let streak = 0;
  while (state.activity[cursor] && state.activity[cursor].xp > 0) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function getDueReviews(state, todayKey) {
  return ALL_SESSIONS.filter((session) => {
    const review = state.reviews[session.id];
    return review && review.dueDate <= todayKey;
  }).map((session) => ({
    session,
    review: state.reviews[session.id],
  }));
}

export function getReviewSchedule(state, todayKey) {
  return Object.entries(state.reviews)
    .map(([sessionId, review]) => {
      const session = SESSION_MAP[sessionId];
      if (!session) return null;
      const diff = diffInDays(review.dueDate, todayKey);
      return {
        session,
        review,
        diff,
        isDue: diff <= 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.review.dueDate < b.review.dueDate ? -1 : 1));
}

export function getPathProgress(state) {
  const completed = ALL_SESSIONS.filter(
    (session) => state.completedSessions[session.id]
  ).length;
  return {
    completed,
    total: ALL_SESSIONS.length,
    percent: Math.round((completed / ALL_SESSIONS.length) * 100),
  };
}

export function getNextSession(state) {
  return (
    ALL_SESSIONS.find((session) => !state.completedSessions[session.id]) || null
  );
}
