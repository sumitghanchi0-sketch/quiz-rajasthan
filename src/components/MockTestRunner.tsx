import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid2x2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { ExamResult, MockTest, QuestionAnswerState } from '../types/quiz';
import {
  countPaletteStatuses,
  evaluateExam,
  formatTimer,
  getPaletteStatus,
  MARKS_CORRECT,
  MARKS_WRONG,
  OPTION_LABELS,
} from '../utils/scoring';
import { QuestionBody } from './QuestionBody';

interface MockTestRunnerProps {
  test: MockTest;
  onComplete: (result: ExamResult) => void;
  onExit: () => void;
}

export function MockTestRunner({ test, onComplete, onExit }: MockTestRunnerProps) {
  const totalSeconds = Math.max(60, test.timeMinutes * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [answers, setAnswers] = useState<Record<number, QuestionAnswerState>>({
    0: { selectedOption: null, markedForReview: false, visited: true },
  });
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState(false);
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const finalizeSubmit = useCallback(
    (remainingSeconds: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const timeTaken = Math.max(0, totalSeconds - remainingSeconds);
      const result = evaluateExam(test.questions, answersRef.current, timeTaken);
      onComplete(result);
    },
    [onComplete, test.questions, totalSeconds]
  );

  // Live countdown timer with auto-submit at 00:00
  useEffect(() => {
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          finalizeSubmit(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [finalizeSubmit]);

  const currentQuestion = test.questions[currentIndex];
  const currentState: QuestionAnswerState = answers[currentIndex] ?? {
    selectedOption: null,
    markedForReview: false,
    visited: true,
  };

  const paletteCounts = useMemo(
    () => countPaletteStatuses(test.questions.length, answers),
    [test.questions.length, answers]
  );

  const navigateTo = (targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= test.questions.length) return;
    setCurrentIndex(targetIndex);
    setAnswers((prev) => {
      const existing = prev[targetIndex];
      if (existing?.visited) return prev;
      return {
        ...prev,
        [targetIndex]: {
          selectedOption: existing?.selectedOption ?? null,
          markedForReview: existing?.markedForReview ?? false,
          visited: true,
        },
      };
    });
    setIsMobilePaletteOpen(false);
  };

  const handleSelectOption = (optionIndex: number) => {
    setAnswers((prev) => {
      const existing = prev[currentIndex] ?? {
        selectedOption: null,
        markedForReview: false,
        visited: true,
      };
      return {
        ...prev,
        [currentIndex]: {
          ...existing,
          selectedOption: optionIndex,
          visited: true,
        },
      };
    });
  };

  const handleClearResponse = () => {
    setAnswers((prev) => {
      const existing = prev[currentIndex] ?? {
        selectedOption: null,
        markedForReview: false,
        visited: true,
      };
      return {
        ...prev,
        [currentIndex]: {
          ...existing,
          selectedOption: null,
          visited: true,
        },
      };
    });
  };

  const handleToggleMarkAndNext = () => {
    setAnswers((prev) => {
      const existing = prev[currentIndex] ?? {
        selectedOption: null,
        markedForReview: false,
        visited: true,
      };
      const nextMarked = !existing.markedForReview;
      const updated: Record<number, QuestionAnswerState> = {
        ...prev,
        [currentIndex]: {
          ...existing,
          markedForReview: nextMarked,
          visited: true,
        },
      };
      return updated;
    });
    if (currentIndex < test.questions.length - 1) {
      navigateTo(currentIndex + 1);
    }
  };

  const handleSaveAndNext = () => {
    if (currentIndex < test.questions.length - 1) {
      navigateTo(currentIndex + 1);
    } else {
      setIsSubmitDialogOpen(true);
    }
  };

  const isLowTime = secondsLeft <= 120;
  const isCriticalTime = secondsLeft <= 60;

  const renderPaletteGrid = () => (
    <div className="space-y-5">
      {/* Status Summary Legend (Color + Text Labels) */}
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
          <span className="font-medium">Answered</span>
          <span className="font-mono font-bold tabular-nums">
            {paletteCounts.answered + paletteCounts['marked-answered']}
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
          <span className="font-medium">Not Answered</span>
          <span className="font-mono font-bold tabular-nums">
            {paletteCounts['not-answered']}
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-violet-50 border border-violet-200 text-violet-900">
          <span className="font-medium">Marked</span>
          <span className="font-mono font-bold tabular-nums">
            {paletteCounts.marked + paletteCounts['marked-answered']}
          </span>
        </div>
        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700">
          <span className="font-medium">Not Visited</span>
          <span className="font-mono font-bold tabular-nums">
            {paletteCounts['not-visited']}
          </span>
        </div>
      </div>

      {/* Numbered Question Palette */}
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-2.5">
          Question Palette
        </p>
        <div className="grid grid-cols-5 gap-2" data-testid="question-palette">
          {test.questions.map((q, idx) => {
            const status = getPaletteStatus(answers[idx]);
            const isCurrent = idx === currentIndex;

            let buttonStyle =
              'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
            if (status === 'answered') {
              buttonStyle =
                'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700';
            } else if (status === 'not-answered') {
              buttonStyle =
                'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100';
            } else if (status === 'marked') {
              buttonStyle =
                'bg-violet-600 text-white border-violet-700 hover:bg-violet-700';
            } else if (status === 'marked-answered') {
              buttonStyle =
                'bg-violet-700 text-white border-emerald-400 hover:bg-violet-800';
            }

            return (
              <button
                key={q.questionNumber}
                type="button"
                onClick={() => navigateTo(idx)}
                aria-label={`Go to Question ${idx + 1} (${status})`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`relative h-10 w-full rounded-lg border text-sm font-mono font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${buttonStyle} ${
                  isCurrent ? 'ring-2 ring-blue-700 ring-offset-2' : ''
                }`}
              >
                {idx + 1}
                {status === 'marked-answered' && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Compact Sticky Exam Top Bar (56px height to respect mobile 15% cap) */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit mock test"
              className="p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {test.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              role="timer"
              aria-live="off"
              aria-label={`Time left ${formatTimer(secondsLeft)}`}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-sm font-mono font-semibold tabular-nums ${
                isCriticalTime
                  ? 'bg-rose-50 border-rose-300 text-rose-700'
                  : isLowTime
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-slate-100 border-slate-200 text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setIsMobilePaletteOpen(true)}
              aria-label="Open question palette"
              className="lg:hidden inline-flex items-center justify-center p-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer min-h-[36px] min-w-[36px]"
            >
              <Grid2x2 className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsSubmitDialogOpen(true)}
              className="px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              <span className="sm:hidden">Submit</span>
              <span className="hidden sm:inline">Submit Test</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Exam Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-20 lg:pb-8 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Left: Active Question Card */}
        <section
          aria-label="Active question"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
        >
          {/* Question Header Bar */}
          <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-bold text-slate-900 font-mono tabular-nums">
                Q.{currentQuestion.questionNumber}
              </span>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 font-mono tabular-nums">
                {test.questions.length}
              </span>
              {currentQuestion.subject && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-600 font-medium">
                    {currentQuestion.subject}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span className="text-emerald-700 font-semibold">
                +{MARKS_CORRECT}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="text-rose-700 font-semibold">{MARKS_WRONG}</span>
              {currentState.markedForReview && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-sans font-semibold text-violet-700">
                    Marked for Review
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Question Body & Options */}
          <div className="p-5 sm:p-7 space-y-6">
            <QuestionBody question={currentQuestion} />

            <div
              role="radiogroup"
              aria-label={`Options for question ${currentQuestion.questionNumber}`}
              className="space-y-3"
            >
              {currentQuestion.options.map((optionText, optIdx) => {
                const isSelected = currentState.selectedOption === optIdx;
                const letter = OPTION_LABELS[optIdx];
                return (
                  <button
                    key={optIdx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-colors cursor-pointer min-h-[54px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                      isSelected
                        ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5 border transition-colors ${
                        isSelected
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-[15px] sm:text-base leading-snug pt-0.5">
                      {optionText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Action Footer */}
          <div className="hidden lg:flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/60">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleMarkAndNext}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bookmark className="w-4 h-4" aria-hidden="true" />
                <span>
                  {currentState.markedForReview
                    ? 'Unmark Review'
                    : 'Mark for Review & Next'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                disabled={currentState.selectedOption === null}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Clear Response</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => navigateTo(currentIndex - 1)}
                className="inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="inline-flex items-center gap-1 px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {currentIndex === test.questions.length - 1
                    ? 'Finish & Review'
                    : 'Save & Next'}
                </span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Right: Desktop Sticky Question Palette Panel */}
        <aside
          aria-label="Question navigation panel"
          className="hidden lg:flex flex-col bg-white border border-slate-200 rounded-xl p-5 sticky top-20 space-y-6"
        >
          {renderPaletteGrid()}

          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsSubmitDialogOpen(true)}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Submit Test
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Compact Bottom Controls (56px height — total sticky 112px <= 13.3% on 844px) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-white border-t border-slate-200 px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => navigateTo(currentIndex - 1)}
          aria-label="Previous question"
          className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          Prev
        </button>

        <button
          type="button"
          onClick={handleToggleMarkAndNext}
          className="px-3 py-2 text-xs font-semibold text-violet-800 bg-violet-50 border border-violet-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          {currentState.markedForReview ? 'Unmark' : 'Mark'}
        </button>

        <button
          type="button"
          onClick={handleClearResponse}
          disabled={currentState.selectedOption === null}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={handleSaveAndNext}
          className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer min-h-[40px]"
        >
          {currentIndex === test.questions.length - 1 ? 'Submit' : 'Save & Next'}
        </button>
      </div>

      {/* Mobile Palette Slide-Over Sheet */}
      {isMobilePaletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question Palette"
          className="fixed inset-0 z-40 lg:hidden flex justify-end bg-slate-900/50"
        >
          <div className="w-full max-w-xs bg-white h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Question Palette
                </h2>
                <button
                  type="button"
                  onClick={() => setIsMobilePaletteOpen(false)}
                  aria-label="Close question palette"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderPaletteGrid()}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMobilePaletteOpen(false);
                setIsSubmitDialogOpen(true);
              }}
              className="mt-6 w-full py-3 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Submit Test
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {isSubmitDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="space-y-1.5">
              <h2
                id="submit-dialog-title"
                className="text-lg font-bold text-slate-900"
              >
                Submit Mock Test?
              </h2>
              <p className="text-sm text-slate-600">
                Review your attempt summary before calculating your final RPSC/RSSB
                score.
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Answered</dt>
                <dd className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                  {paletteCounts.answered + paletteCounts['marked-answered']}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Not Answered</dt>
                <dd className="text-lg font-bold font-mono tabular-nums text-rose-700">
                  {paletteCounts['not-answered']}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Marked for Review</dt>
                <dd className="text-lg font-bold font-mono tabular-nums text-violet-700">
                  {paletteCounts.marked + paletteCounts['marked-answered']}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Not Visited</dt>
                <dd className="text-lg font-bold font-mono tabular-nums text-slate-700">
                  {paletteCounts['not-visited']}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSubmitDialogOpen(false)}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Resume Test
              </button>
              <button
                type="button"
                onClick={() => finalizeSubmit(secondsLeft)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Confirm &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
    }
