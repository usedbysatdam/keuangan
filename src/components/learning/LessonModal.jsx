"use client";

import { BookOpen, Check, CircleCheck, Clock, X } from "lucide-react";
import Modal from "@/components/shared/Modal";
import { formatDateShort } from "@/lib/utils/date";

export default function LessonModal({
  session,
  completedEntry,
  quizResult,
  review,
  onClose,
  onComplete,
  onStartQuiz,
}) {
  const done = Boolean(completedEntry);
  const quizDone = Boolean(quizResult);

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy="lesson-modal-title"
      size="lg"
      className="learning-modal"
    >
      <div className="learning-modal__head">
        <div>
          <p className="eyebrow">
            {session.stageLabel} · {session.duration}
          </p>
          <h2 id="lesson-modal-title">{session.title}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup materi">
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="learning-modal__body">
        <p className="learning-lesson__summary">{session.summary}</p>

        <div className="learning-lesson__meta">
          <span>
            <Clock aria-hidden="true" />
            {session.duration}
          </span>
          <span>
            <BookOpen aria-hidden="true" />
            {session.level}
          </span>
          <span>{session.quiz.length} soal kuis</span>
        </div>

        <div className="learning-lesson__content">
          {session.material.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="learning-takeaways">
          <h3>Poin kunci</h3>
          <ul>
            {session.takeaways.map((item) => (
              <li key={item}>
                <span aria-hidden="true">
                  <Check />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {done ? (
          <div className="learning-status learning-status--done">
            <CircleCheck aria-hidden="true" />
            <div>
              <strong>Sesi selesai</strong>
              <span>Ditandai selesai {formatDateShort(completedEntry.completedAt)}.</span>
            </div>
          </div>
        ) : null}

        {quizDone && review ? (
          <div className="learning-status learning-status--info">
            <div>
              <strong>
                Kuis awal {quizResult.correct}/{quizResult.total} benar
              </strong>
              <span>
                Ulangan berikutnya {formatDateShort(review.dueDate)}. Jawaban benar memberi XP
                tambahan.
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="learning-modal__foot">
        {!done ? (
          <button type="button" className="btn btn--primary btn--block" onClick={onComplete}>
            Tandai selesai & mulai kuis
          </button>
        ) : null}

        {done && !quizDone ? (
          <button type="button" className="btn btn--primary btn--block" onClick={onStartQuiz}>
            Mulai kuis singkat
          </button>
        ) : null}

        {done && quizDone ? (
          <button type="button" className="btn btn--ghost btn--block" onClick={onClose}>
            Tutup materi
          </button>
        ) : null}
      </div>
    </Modal>
  );
}
