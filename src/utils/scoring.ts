import type {
  ExamResult,
  PaletteStatus,
  Question,
  QuestionAnswerState,
  QuestionOutcome,
  QuestionResultDetail,
} from '../types/quiz';

export const MARKS_CORRECT = 2;
export const MARKS_WRONG = -0.66;
export const MARKS_UNATTEMPTED = 0;
export const MARKS_DELETED_BONUS = 2;

export const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getPaletteStatus(state: QuestionAnswerState | undefined): PaletteStatus {
  if (!state || !state.visited) {
    return 'not-visited';
  }
  const hasAnswer = state.selectedOption !== null;
  if (state.markedForReview && hasAnswer) {
    return 'marked-answered';
  }
  if (state.markedForReview) {
    return 'marked';
  }
  if (hasAnswer) {
    return 'answered';
  }
  return 'not-answered';
}

export function countPaletteStatuses(
  totalQuestions: number,
  answers: Record<number, QuestionAnswerState>
): Record<PaletteStatus, number> {
  const counts: Record<PaletteStatus, number> = {
    'not-visited': 0,
    'not-answered': 0,
    answered: 0,
    marked: 0,
    'marked-answered': 0,
  };

  for (let i = 0; i < totalQuestions; i++) {
    const status = getPaletteStatus(answers[i]);
    counts[status] += 1;
  }

  return counts;
}

/**
 * Evaluates a completed mock test according to RPSC / RSSB PYQ marking:
 * - Correct: +2 marks
 * - Wrong: -0.66 marks
 * - Unattempted: 0 marks
 * - Deleted (*): No negative penalty; awarded full bonus (+2 marks) so maxScore stays aligned
 *   with totalQuestions * 2, and excluded from wrong/accuracy denominator.
 */
export function evaluateExam(
  questions: Question[],
  answers: Record<number, QuestionAnswerState>,
  timeTakenSeconds: number
): ExamResult {
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let deletedCount = 0;
  let rawScore = 0;

  const details: QuestionResultDetail[] = questions.map((question, index) => {
    const state = answers[index];
    const selectedOption = state?.selectedOption ?? null;

    let outcome: QuestionOutcome;
    let marksAwarded: number;

    if (question.isDeleted) {
      outcome = 'deleted';
      marksAwarded = MARKS_DELETED_BONUS;
      deletedCount += 1;
    } else if (selectedOption === null) {
      outcome = 'unattempted';
      marksAwarded = MARKS_UNATTEMPTED;
      unattemptedCount += 1;
    } else if (selectedOption === question.correctIndex) {
      outcome = 'correct';
      marksAwarded = MARKS_CORRECT;
      correctCount += 1;
    } else {
      outcome = 'wrong';
      marksAwarded = MARKS_WRONG;
      wrongCount += 1;
    }

    rawScore += marksAwarded;

    return {
      question,
      selectedOption,
      outcome,
      marksAwarded,
    };
  });

  const attemptedEvaluated = correctCount + wrongCount;
  const accuracyPercent =
    attemptedEvaluated > 0
      ? roundScore((correctCount / attemptedEvaluated) * 100)
      : 0;

  return {
    totalQuestions: questions.length,
    evaluatedQuestions: questions.length - deletedCount,
    correctCount,
    wrongCount,
    unattemptedCount,
    deletedCount,
    totalScore: roundScore(rawScore),
    maxScore: roundScore(questions.length * MARKS_CORRECT),
    accuracyPercent,
    timeTakenSeconds: Math.max(0, Math.floor(timeTakenSeconds)),
    details,
  };
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatDurationHuman(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
    }
