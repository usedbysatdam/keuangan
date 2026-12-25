"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  Clock,
  Flame,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import { useToast } from "@/components/shared/Toast";
import LessonModal from "./LessonModal";
import QuizModal from "./QuizModal";
import {
  ALL_SESSIONS,
  CURRICULUM,
  LEARNING_STORAGE_KEY,
  LEARNING_XP,
  REVIEW_INTERVALS,
  SESSION_MAP,
  WEEKLY_TARGET_OPTIONS,
} from "@/features/learning/learning-data";
import {
  completeSession,
  createInitialLearningState,
  getDueReviews,
  getLearningStreak,
  getNextSession,
  getPathProgress,
  getReviewSchedule,
  getTotalXp,
  getWeekStats,
  recordQuizResult,
  recordReview,
  sanitizeLearningState,
  setWeeklyTarget,
} from "@/features/learning/learning-progress";
import { formatFullDate } from "@/lib/utils/date";

function getReviewDueLabel(diff) {
  if (diff === 0) return "Jatuh tempo hari ini";
  if (diff < 0) return `Terlambat ${Math.abs(diff)} hari`;
  if (diff === 1) return "Besok";
  return `${diff} hari lagi`;
}

export default function LearningPageClient({ todayKey }) {
  const { toast } = useToast();
  const [state, setState] = useState(() => createInitialLearningState());
  const [hydrated, setHydrated] = useState(false);
  const [modal, setModal] = useState(null);
  const [reviewQueue, setReviewQueue] = useState([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LEARNING_STORAGE_KEY);
      if (raw) {
        const saved = sanitizeLearningState(JSON.parse(raw));
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (saved) setState(saved);
      }
    } catch {
      // Corrupt/unavailable storage falls back to a fresh learning state.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode can block storage; in-memory progress still works.
    }
  }, [state, hydrated]);

  const weekStats = useMemo(() => getWeekStats(state, todayKey), [state, todayKey]);
  const totalXp = useMemo(() => getTotalXp(state), [state]);
  const streak = useMemo(() => getLearningStreak(state, todayKey), [state, todayKey]);
  const dueReviews = useMemo(() => getDueReviews(state, todayKey), [state, todayKey]);
  const reviewSchedule = useMemo(
    () => getReviewSchedule(state, todayKey),
    [state, todayKey]
  );
  const pathProgress = useMemo(() => getPathProgress(state), [state]);
  const nextSession = useMemo(() => getNextSession(state), [state]);

  const activeSession = modal ? SESSION_MAP[modal.sessionId] : null;

  const openLesson = (sessionId) => {
    if (!hydrated) return;
    setModal({ kind: "lesson", sessionId });
  };

  const closeModal = () => {
    setModal(null);
    setReviewQueue([]);
  };

  const handleCompleteLesson = (session) => {
    const result = completeSession(state, session.id, todayKey);
    setState(result.state);
    if (result.awardedXp > 0) {
      toast({
        title: result.weeklyBonus ? "Sesi selesai + bonus target" : "Sesi selesai",
        description: result.weeklyBonus
          ? `+${result.awardedXp} XP, termasuk bonus ${LEARNING_XP.weeklyBonus} XP karena target minggu ini tercapai.`
          : `+${result.awardedXp} XP masuk ke progres belajar. Lanjut ke kuis singkat.`,
        tone: "success",
      });
    }
    setModal({ kind: "quiz", sessionId: session.id });
  };

  const handleQuizSubmit = (correct, total) => {
    if (!activeSession) return null;
    const result = recordQuizResult(
      state,
      activeSession.id,
      correct,
      total,
      todayKey
    );
    setState(result.state);
    if (result.awardedXp > 0) {
      toast({
        title: "Kuis tersimpan",
        description: `+${result.awardedXp} XP. Soal masuk jadwal ulangan berkala.`,
        tone: "success",
      });
    }
    return result;
  };

  const handleReviewSubmit = (correct, total) => {
    if (!activeSession) return null;
    const result = recordReview(state, activeSession.id, correct, total, todayKey);
    setState(result.state);
    toast({
      title: result.passed ? "Ulangan lulus" : "Perlu diulang",
      description: `+${result.awardedXp} XP · ${correct}/${total} benar. Ulangan berikutnya ${result.interval} hari lagi.`,
      tone: result.passed ? "success" : "default",
    });
    return result;
  };

  const handleStartReview = () => {
    if (!hydrated || dueReviews.length === 0) return;
    const queue = dueReviews.map((item) => item.session.id);
    setReviewQueue(queue);
    setModal({ kind: "review", sessionId: queue[0] });
  };

  const handleNextReview = () => {
    const rest = reviewQueue.slice(1);
    if (rest.length === 0) {
      closeModal();
      return;
    }
    setReviewQueue(rest);
    setModal({ kind: "review", sessionId: rest[0] });
  };

  const handleTargetChange = (target) => {
    if (!hydrated || target === state.weeklyTarget) return;
    const result = setWeeklyTarget(state, target, todayKey);
    setState(result.state);
    toast({
      title: `Target mingguan ${target} sesi`,
      description: result.weeklyBonus
        ? `Target tercapai. Bonus +${result.awardedXp} XP ditambahkan.`
        : "Target tersimpan di perangkat ini.",
      tone: result.weeklyBonus ? "success" : "default",
    });
  };

  const activeWeekBonus = Boolean(state.weeklyBonus[weekStats.week.start]);

  return (
    <div className="learning-page">
      <header className="learning-hero surface-card">
        <div className="learning-hero__top">
          <AppIconTile icon="graduation-cap" variant="soft-blue" size="lg" />
          <span className="pill pill--success">
            <CircleCheck aria-hidden="true" />
            Modul aktif
          </span>
        </div>
        <p className="eyebrow">Modul belajar · {formatFullDate(todayKey)}</p>
        <h1>Belajar terarah, bukan tumpukan materi.</h1>
        <p className="learning-hero__lead">
          Jalur belajar singkat seputar literasi keuangan, manajemen waktu, dan
          keterampilan kuliah. Setiap sesi selesai dalam 10–15 menit, lalu diuji dengan
          kuis dan ulangan berkala.
        </p>
        <div className="learning-hero__meta">
          <span>
            <BookOpen aria-hidden="true" />
            {ALL_SESSIONS.length} sesi terkurasi
          </span>
          <span>
            <Clock aria-hidden="true" />
            10–15 menit per sesi
          </span>
          <span>
            <Check aria-hidden="true" />
            Progres tersimpan di perangkat
          </span>
        </div>
      </header>

      <section className="learning-metrics" aria-label="Ringkasan progres belajar">
        <div className="learning-metric surface-card">
          <span className="learning-metric__icon learning-metric__icon--amber">
            <Zap aria-hidden="true" />
          </span>
          <div>
            <strong className="tabular">{totalXp} XP</strong>
            <span>Total XP belajar</span>
            <small>Dari sesi, kuis, dan ulangan</small>
          </div>
        </div>
        <div className="learning-metric surface-card">
          <span className="learning-metric__icon learning-metric__icon--orange">
            <Flame aria-hidden="true" />
          </span>
          <div>
            <strong className="tabular">{streak} hari</strong>
            <span>Streak belajar</span>
            <small>Hari aktif beruntun, tetap boleh istirahat</small>
          </div>
        </div>
        <div className="learning-metric surface-card">
          <span className="learning-metric__icon learning-metric__icon--blue">
            <Target aria-hidden="true" />
          </span>
          <div>
            <strong className="tabular">
              {pathProgress.completed}/{pathProgress.total} sesi
            </strong>
            <span>Progres jalur belajar</span>
            <small>{pathProgress.percent}% kurikulum selesai</small>
          </div>
        </div>
      </section>

      <div className="learning-layout">
        <div className="learning-main">
          <section aria-labelledby="learning-path-heading">
            <div className="section-heading">
              <div>
                <h2 id="learning-path-heading">Jalur belajar terkurasi</h2>
                <p>Materi disusun bertahap dari dasar sampai studi kasus.</p>
              </div>
              <span className="pill pill--muted">
                {pathProgress.completed}/{pathProgress.total} selesai
              </span>
            </div>

            <div className="learning-stages">
              {CURRICULUM.map((stage, stageIndex) => {
                const stageDone = stage.sessions.filter(
                  (session) => state.completedSessions[session.id]
                ).length;
                return (
                  <section
                    className="learning-stage surface-card"
                    key={stage.id}
                    aria-labelledby={`learning-stage-${stage.id}`}
                  >
                    <header className="learning-stage__head">
                      <span className="learning-stage__index tabular" aria-hidden="true">
                        {String(stageIndex + 1).padStart(2, "0")}
                      </span>
                      <div className="learning-stage__copy">
                        <h3 id={`learning-stage-${stage.id}`}>{stage.label}</h3>
                        <p>{stage.description}</p>
                      </div>
                      <span className="learning-stage__count tabular">
                        {stageDone}/{stage.sessions.length}
                      </span>
                    </header>

                    <div className="learning-session-list">
                      {stage.sessions.map((session) => {
                        const fullSession = SESSION_MAP[session.id];
                        const done = Boolean(state.completedSessions[session.id]);
                        const quiz = state.quizResults[session.id];
                        const reviewEntry = state.reviews[session.id];
                        const isNext = nextSession?.id === session.id;
                        const reviewDue =
                          reviewEntry && reviewEntry.dueDate <= todayKey;

                        return (
                          <button
                            type="button"
                            key={session.id}
                            className={`learning-session${done ? " is-done" : ""}${
                              isNext ? " is-next" : ""
                            }`}
                            onClick={() => openLesson(session.id)}
                            disabled={!hydrated}
                            aria-label={`Buka materi ${session.title}, ${session.duration}. ${
                              done ? "Sudah selesai." : "Belum selesai."
                            }`}
                          >
                            <span
                              className="learning-session__mark"
                              aria-hidden="true"
                            >
                              {done ? <Check /> : <BookOpen />}
                            </span>
                            <span className="learning-session__copy">
                              <span className="learning-session__eyebrow">
                                {session.level} · {session.duration}
                              </span>
                              <strong>{session.title}</strong>
                              <span className="learning-session__summary">
                                {session.summary}
                              </span>
                              <span className="learning-session__tags">
                                {done ? (
                                  <span className="pill pill--success">
                                    <Check aria-hidden="true" />
                                    Selesai
                                  </span>
                                ) : null}
                                {!done && isNext ? (
                                  <span className="pill learning-pill--info">
                                    Mulai di sini
                                  </span>
                                ) : null}
                                {done && quiz ? (
                                  <span className="pill pill--muted">
                                    Kuis {quiz.correct}/{quiz.total}
                                  </span>
                                ) : null}
                                {done && !quiz ? (
                                  <span className="pill pill--warning">
                                    Kuis belum dikerjakan
                                  </span>
                                ) : null}
                                {reviewDue ? (
                                  <span className="pill learning-pill--review">
                                    <Sparkles aria-hidden="true" />
                                    Ulangan jatuh tempo
                                  </span>
                                ) : null}
                                {done && fullSession.quiz.length > 0 && quiz ? (
                                  <span className="pill pill--muted">
                                    {fullSession.quiz.length} soal
                                  </span>
                                ) : null}
                              </span>
                            </span>
                            <ChevronRight
                              className="learning-session__chevron"
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="learning-aside">
          <section
            className="learning-aside-card surface-card"
            aria-labelledby="learning-target-heading"
          >
            <div className="learning-aside-card__head">
              <span className="learning-aside-card__icon learning-aside-card__icon--blue">
                <Target aria-hidden="true" />
              </span>
              <div>
                <p className="learning-aside-card__kicker">Target belajar mingguan</p>
                <h2 id="learning-target-heading">
                  {weekStats.completed} dari {weekStats.target} sesi
                </h2>
              </div>
            </div>

            <div
              className="learning-target-progress"
              role="progressbar"
              aria-label="Progres target belajar mingguan"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={weekStats.percent}
            >
              <span style={{ width: `${weekStats.percent}%` }} />
            </div>

            <p className="learning-target-copy">
              {weekStats.remaining === 0
                ? activeWeekBonus
                  ? "Target minggu ini tercapai dan bonus XP sudah masuk. Sisa hari boleh dipakai untuk istirahat."
                  : "Target minggu ini tercapai. Sisa hari boleh dipakai untuk istirahat."
                : `${weekStats.remaining} sesi lagi untuk mencapai target minggu ini (${weekStats.week.label}).`}
            </p>

            <div
              className="learning-target-picker"
              role="group"
              aria-label="Pilih target sesi mingguan"
            >
              {WEEKLY_TARGET_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option}
                  className={`learning-target-option${
                    state.weeklyTarget === option ? " is-active" : ""
                  }`}
                  aria-pressed={state.weeklyTarget === option}
                  onClick={() => handleTargetChange(option)}
                  disabled={!hydrated}
                >
                  {option} sesi
                </button>
              ))}
            </div>
            <p className="learning-target-note">
              Pilih 3–5 sesi per minggu. Sisakan minimal 2 hari istirahat; tidak ada
              hukuman untuk hari libur.
            </p>

            <ul className="learning-target-rewards">
              <li>
                <Zap aria-hidden="true" />
                +{LEARNING_XP.session} XP per sesi selesai
              </li>
              <li>
                <Flame aria-hidden="true" />
                Streak dihitung dari hari belajar aktif
              </li>
              <li>
                <Award aria-hidden="true" />
                +{LEARNING_XP.weeklyBonus} XP sekali saat target tercapai
              </li>
            </ul>
          </section>

          <section
            className="learning-aside-card surface-card"
            aria-labelledby="learning-review-heading"
          >
            <div className="learning-aside-card__head">
              <span className="learning-aside-card__icon learning-aside-card__icon--green">
                <BookOpen aria-hidden="true" />
              </span>
              <div>
                <p className="learning-aside-card__kicker">Kuis & pengulangan</p>
                <h2 id="learning-review-heading">Jadwal ulangan berkala</h2>
              </div>
            </div>

            {dueReviews.length > 0 ? (
              <div className="learning-review-due">
                <strong>{dueReviews.length} sesi siap diulang</strong>
                <p>
                  Jawab tanpa melihat materi. Jadwal berikutnya menyesuaikan hasil
                  ulangan.
                </p>
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={handleStartReview}
                  disabled={!hydrated}
                >
                  Mulai ulangan
                </button>
              </div>
            ) : (
              <div className="learning-review-clear">
                <CircleCheck aria-hidden="true" />
                <div>
                  <strong>
                    {reviewSchedule.length
                      ? "Tidak ada ulangan jatuh tempo"
                      : "Belum ada jadwal ulangan"}
                  </strong>
                  <span>
                    {reviewSchedule.length
                      ? "Jadwal berikutnya terlihat di daftar di bawah."
                      : "Selesaikan materi dan kuis awal untuk mulai jadwal pengulangan."}
                  </span>
                </div>
              </div>
            )}

            {reviewSchedule.length > 0 ? (
              <ul className="learning-review-list">
                {reviewSchedule.map(({ session, review, diff, isDue }) => (
                  <li key={session.id}>
                    <span
                      className="learning-review-list__dot"
                      data-due={isDue ? "true" : "false"}
                      aria-hidden="true"
                    />
                    <span className="learning-review-list__copy">
                      <strong>{session.title}</strong>
                      <small>
                        Tahap {review.stage + 1} · interval{" "}
                        {REVIEW_INTERVALS[review.stage]} hari
                      </small>
                    </span>
                    <span
                      className={`learning-review-list__tag${
                        isDue ? " is-due" : ""
                      }`}
                    >
                      {getReviewDueLabel(diff)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </aside>
      </div>

      {modal?.kind === "lesson" && activeSession ? (
        <LessonModal
          key={`lesson-${activeSession.id}`}
          session={activeSession}
          completedEntry={state.completedSessions[activeSession.id]}
          quizResult={state.quizResults[activeSession.id]}
          review={state.reviews[activeSession.id]}
          onClose={closeModal}
          onComplete={() => handleCompleteLesson(activeSession)}
          onStartQuiz={() =>
            setModal({ kind: "quiz", sessionId: activeSession.id })
          }
        />
      ) : null}

      {modal?.kind === "quiz" && activeSession ? (
        <QuizModal
          key={`quiz-${activeSession.id}`}
          mode="quiz"
          session={activeSession}
          onSubmit={handleQuizSubmit}
          onClose={closeModal}
        />
      ) : null}

      {modal?.kind === "review" && activeSession ? (
        <QuizModal
          key={`review-${activeSession.id}`}
          mode="review"
          session={activeSession}
          onSubmit={handleReviewSubmit}
          onClose={closeModal}
          onNext={handleNextReview}
          hasNext={reviewQueue.length > 1}
        />
      ) : null}
    </div>
  );
}
