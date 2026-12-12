import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { ExamResult, MockTest, QuestionOutcome } from '../types/quiz';
import { formatDurationHuman, OPTION_LABELS } from '../utils/scoring';
import { QuestionBody } from './QuestionBody';

interface ResultScreenProps {
  test: MockTest;
  result: ExamResult;
  onRetake: () => void;
  onBackHome: () => void;
}

type ReviewFilter = 'all' | QuestionOutcome;

export function ResultScreen({
  test,
  result,
  onRetake,
  onBackHome,
}: ResultScreenProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const filteredDetails = useMemo(() => {
    if (filter === 'all') return result.details;
    return result.details.filter((d) => d.outcome === filter);
  }, [filter, result.details]);

  const total = Math.max(1, result.totalQuestions);
  const correctWidth = (result.correctCount / total) * 100;
  const wrongWidth = (result.wrongCount / total) * 100;
  const deletedWidth = (result.deletedCount / total) * 100;
  const unattemptedWidth = (result.unattemptedCount / total) * 100;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            {test.board} · Performance Analysis &amp; Official Solution Review
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {test.title}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Retake Test</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>All Mock Tests</span>
          </button>
        </div>
      </div>

      {/* 4-Column Score Summary Strip */}
      <section
        aria-label="Test score summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Score</p>
          <p
            data-testid="result-total-score"
            className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900"
          >
            {result.totalScore.toFixed(2)}
            <span className="text-sm font-medium text-slate-500">
              {' '}
              / {result.maxScore}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            RPSC/RSSB +2 / -0.66 scheme
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Accuracy</p>
          <p
            data-testid="result-accuracy"
            className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-blue-700"
          >
            {result.accuracyPercent.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {result.correctCount} right out of{' '}
            {result.correctCount + result.wrongCount} attempted
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Right / Wrong</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums">
            <span className="text-emerald-700">{result.correctCount}</span>
            <span className="text-slate-300 mx-1.5">/</span>
            <span className="text-rose-700">{result.wrongCount}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {result.unattemptedCount} unattempted
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Time Taken &amp; Bonus
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
            {formatDurationHuman(result.timeTakenSeconds)}
          </p>
          <p className="mt-1 text-xs text-amber-700 font-medium tabular-nums">
            {result.deletedCount} Deleted (*) Bonus
          </p>
        </div>
      </section>

      {/* Visual Breakdown Proportion Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
          <span>Attempt Distribution ({result.totalQuestions} Questions)</span>
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span className="text-emerald-700">
              Correct: {result.correctCount} (+
              {(result.correctCount * 2).toFixed(2)})
            </span>
            <span className="text-rose-700">
              Wrong: {result.wrongCount} (-
              {(result.wrongCount * 0.66).toFixed(2)})
            </span>
            <span className="text-slate-600">
              Unattempted: {result.unattemptedCount}
            </span>
            {result.deletedCount > 0 && (
              <span className="text-amber-700">
                Deleted (*): {result.deletedCount} (+
                {(result.deletedCount * 2).toFixed(2)} bonus)
              </span>
            )}
          </div>
        </div>

        <div
          className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex"
          role="img"
          aria-label={`Correct ${result.correctCount}, Wrong ${result.wrongCount}, Deleted ${result.deletedCount}, Unattempted ${result.unattemptedCount}`}
        >
          {correctWidth > 0 && (
            <div
              className="bg-emerald-600 h-full"
              style={{ width: `${correctWidth}%` }}
            />
          )}
          {wrongWidth > 0 && (
            <div
              className="bg-rose-600 h-full"
              style={{ width: `${wrongWidth}%` }}
            />
          )}
          {deletedWidth > 0 && (
            <div
              className="bg-amber-500 h-full"
              style={{ width: `${deletedWidth}%` }}
            />
          )}
          {unattemptedWidth > 0 && (
            <div
              className="bg-slate-300 h-full"
              style={{ width: `${unattemptedWidth}%` }}
            />
          )}
        </div>
      </section>

      {/* Question-by-Question Solution Review */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900">
            Question-by-Question Solution Review
          </h2>

          <div
            role="group"
            aria-label="Filter solutions by result"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
          >
            {(
              [
                { id: 'all', label: `All (${result.totalQuestions})` },
                { id: 'correct', label: `Correct (${result.correctCount})` },
                { id: 'wrong', label: `Wrong (${result.wrongCount})` },
                {
                  id: 'unattempted',
                  label: `Skipped (${result.unattemptedCount})`,
                },
                ...(result.deletedCount > 0
                  ? [
                      {
                        id: 'deleted' as const,
                        label: `Deleted (*) (${result.deletedCount})`,
                      },
                    ]
                  : []),
              ] as Array<{ id: ReviewFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDetails.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
            No questions match this filter.
          </div>
        ) : (
          <div className="space-y-5" data-testid="solution-list">
            {filteredDetails.map((item) => {
              const { question, selectedOption, outcome, marksAwarded } = item;

              let statusIcon = (
                <MinusCircle className="w-4 h-4 text-slate-500" aria-hidden="true" />
              );
              let statusText = 'Unattempted · 0.00';
              let statusClass = 'text-slate-600';

              if (outcome === 'correct') {
                statusIcon = (
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600"
                    aria-hidden="true"
                  />
                );
                statusText = `Correct · +${marksAwarded.toFixed(2)}`;
                statusClass = 'text-emerald-700';
              } else if (outcome === 'wrong') {
                statusIcon = (
                  <XCircle className="w-4 h-4 text-rose-600" aria-hidden="true" />
                );
                statusText = `Wrong · ${marksAwarded.toFixed(2)}`;
                statusClass = 'text-rose-700';
              } else if (outcome === 'deleted') {
                statusIcon = (
                  <AlertCircle
                    className="w-4 h-4 text-amber-600"
                    aria-hidden="true"
                  />
                );
                statusText = `Deleted (*) · Bonus +${marksAwarded.toFixed(2)}`;
                statusClass = 'text-amber-700';
              }

              return (
                <article
                  key={question.questionNumber}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        Q.{question.questionNumber}
                      </span>
                      {question.subject && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-600 font-medium">
                            {question.subject}
                          </span>
                        </>
                      )}
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 font-semibold font-mono text-xs tabular-nums ${statusClass}`}
                    >
                      {statusIcon}
                      <span>{statusText}</span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 space-y-5">
                    <QuestionBody question={question} />

                    <div className="space-y-2.5">
                      {question.options.map((optText, idx) => {
                        const isOfficialCorrect =
                          !question.isDeleted && idx === question.correctIndex;
                        const isUserChoice = selectedOption === idx;

                        let rowClass = 'border-slate-200 bg-white text-slate-700';
                        let letterClass =
                          'bg-slate-100 border-slate-200 text-slate-700';

                        if (isOfficialCorrect) {
                          rowClass =
                            'border-emerald-300 bg-emerald-50/70 text-slate-900';
                          letterClass =
                            'bg-emerald-600 border-emerald-600 text-white';
                        } else if (isUserChoice && !question.isDeleted) {
                          rowClass = 'border-rose-300 bg-rose-50/70 text-slate-900';
                          letterClass = 'bg-rose-600 border-rose-600 text-white';
                        } else if (isUserChoice && question.isDeleted) {
                          rowClass =
                            'border-amber-300 bg-amber-50/70 text-slate-900';
                          letterClass = 'bg-amber-600 border-amber-600 text-white';
                        }

                        return (
                          <div
                            key={idx}
                            className={`flex items-start justify-between gap-3 p-3.5 rounded-lg border text-sm sm:text-[15px] ${rowClass}`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`w-6 h-6 rounded flex items-center justify-center text-xs font-mono font-bold shrink-0 border mt-0.5 ${letterClass}`}
                              >
                                {OPTION_LABELS[idx]}
                              </span>
                              <span className="pt-0.5">{optText}</span>
                            </div>

                            <div className="shrink-0 text-xs font-semibold whitespace-nowrap pt-1">
                              {isOfficialCorrect && isUserChoice && (
                                <span className="text-emerald-700">
                                  Your Answer · Correct
                                </span>
                              )}
                              {isOfficialCorrect && !isUserChoice && (
                                <span className="text-emerald-700">
                                  Correct Answer
                                </span>
                              )}
                              {!isOfficialCorrect &&
                                isUserChoice &&
                                !question.isDeleted && (
                                  <span className="text-rose-700">Your Answer</span>
                                )}
                              {isUserChoice && question.isDeleted && (
                                <span className="text-amber-700">
                                  Your Choice (Deleted *)
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {question.explanation && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed">
                        <p className="text-xs font-semibold text-slate-500 mb-1">
                          Solution Note
                        </p>
                        <p>{question.explanation}</p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
        }
