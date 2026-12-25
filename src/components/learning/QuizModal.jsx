"use client";

import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import Modal from "@/components/shared/Modal";
import { formatDateShort } from "@/lib/utils/date";

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

export default function QuizModal({
  mode = "quiz",
  session,
  onSubmit,
  onClose,
  onNext,
  hasNext = false,
}) {
  const [answers, setAnswers] = useState({});
  const [outcome, setOutcome] = useState(null);

  const total = session.quiz.length;
  const submitted = Boolean(outcome);
  const answeredCount = useMemo(
    () => Object.keys(answers).filter((key) => answers[key] !== undefined).length,
    [answers]
  );
  const allAnswered = answeredCount === total;

  const correctCount = useMemo(() => {
    if (!submitted) return 0;
    return session.quiz.reduce(
      (sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0),
      0
    );
  }, [answers, session.quiz, submitted]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!allAnswered || submitted) return;
    const score = session.quiz.reduce(
      (sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0),
      0
    );
    const result = onSubmit(score, total) || {};
    setOutcome({ ...result, correct: score });
  };

  const isReview = mode === "review";
  const passedReview = isReview && outcome?.passed;
  const titleId = `${mode}-modal-title`;

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy={titleId}
      size="lg"
      className="learning-modal quiz-modal"
    >
      <div className="learning-modal__head">
        <div>
          <p className="eyebrow">
            {isReview ? "Ulangan berkala" : "Kuis setelah materi"} · {session.stageLabel}
          </p>
          <h2 id={titleId}>{session.title}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup kuis">
          <X aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="learning-modal__body">
          <p className="learning-lesson__summary">
            {isReview
              ? "Jawab ulang tanpa melihat materi. Soal yang benar dijadwalkan lebih jauh; yang salah muncul lagi besok."
              : "Jawab tiga soal singkat ini. Setelah dikirim, soal akan masuk jadwal ulangan berkala."}
          </p>

          <div className="quiz-progress-row">
            <span>
              {answeredCount} dari {total} soal dijawab
            </span>
            <span className="pill pill--muted">{isReview ? "Ulangan" : "Kuis awal"}</span>
          </div>

          <div className="quiz-questions">
            {session.quiz.map((question, questionIndex) => (
              <fieldset
                className="quiz-question"
                key={question.question}
                disabled={submitted}
              >
                <legend>
                  <span className="quiz-question__number tabular">
                    {String(questionIndex + 1).padStart(2, "0")}
                  </span>
                  {question.question}
                </legend>
                <div className="quiz-options">
                  {question.options.map((option, optionIndex) => {
                    const chosen = answers[questionIndex] === optionIndex;
                    const correct = question.answer === optionIndex;
                    let stateClass = "";
                    if (submitted) {
                      if (correct) stateClass = "is-correct";
                      else if (chosen) stateClass = "is-wrong";
                    } else if (chosen) {
                      stateClass = "is-chosen";
                    }
                    return (
                      <label
                        key={option}
                        className={`quiz-option ${stateClass}`.trim()}
                      >
                        <input
                          type="radio"
                          name={`${mode}-${session.id}-${questionIndex}`}
                          value={optionIndex}
                          checked={chosen}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [questionIndex]: optionIndex,
                            }))
                          }
                        />
                        <span className="quiz-option__letter" aria-hidden="true">
                          {OPTION_LETTERS[optionIndex]}
                        </span>
                        <span className="quiz-option__text">{option}</span>
                        {submitted && correct ? (
                          <CircleCheck
                            className="quiz-option__icon"
                            aria-hidden="true"
                          />
                        ) : null}
                        {submitted && chosen && !correct ? (
                          <CircleAlert
                            className="quiz-option__icon"
                            aria-hidden="true"
                          />
                        ) : null}
                      </label>
                    );
                  })}
                </div>
                {submitted ? (
                  <p
                    className={`quiz-explanation ${
                      answers[questionIndex] === question.answer
                        ? "is-correct"
                        : "is-wrong"
                    }`}
                  >
                    {question.explanation}
                  </p>
                ) : null}
              </fieldset>
            ))}
          </div>

          {submitted ? (
            <div
              className={`quiz-result ${
                isReview
                  ? passedReview
                    ? "is-passed"
                    : "is-retry"
                  : correctCount === total
                    ? "is-passed"
                    : "is-neutral"
              }`}
              role="status"
            >
              <div className="quiz-result__score">
                <strong className="tabular">
                  {correctCount}/{total}
                </strong>
                <span>jawaban benar</span>
              </div>
              <div className="quiz-result__copy">
                <strong>
                  {isReview
                    ? passedReview
                      ? "Ulangan lulus, jadwal berikutnya diperpanjang."
                      : "Belum lulus, soal ini muncul lagi besok."
                    : correctCount === total
                      ? "Semua benar. Konsep utamanya sudah kuat."
                      : correctCount >= 2
                        ? "Bagus. Ulangan berkala akan menjaga ingatanmu."
                        : "Tidak masalah. Ulangi materi sebentar, lalu cek ulangan besok."}
                </strong>
                <span>
                  {outcome.awardedXp > 0
                    ? `+${outcome.awardedXp} XP masuk ke progres belajar.`
                    : "Tidak ada XP tambahan untuk sesi ini."}
                  {outcome.dueDate
                    ? ` Ulangan berikutnya ${formatDateShort(outcome.dueDate)}.`
                    : ""}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="learning-modal__foot">
          {!submitted ? (
            <>
              <button
                type="submit"
                className="btn btn--primary btn--block"
                disabled={!allAnswered}
              >
                Kirim jawaban
              </button>
              {!allAnswered ? (
                <p className="quiz-submit-hint">
                  Jawab semua soal dulu untuk melihat hasil dan XP.
                </p>
              ) : null}
            </>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={hasNext ? onNext : onClose}
            >
              {hasNext ? "Lanjut ke ulangan berikutnya" : "Selesai"}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
