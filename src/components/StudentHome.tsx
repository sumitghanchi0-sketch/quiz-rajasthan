import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Clock, FileText, RefreshCw } from 'lucide-react';
import type { ExamBoard, MockTest } from '../types/quiz';
import { MARKS_CORRECT, MARKS_WRONG } from '../utils/scoring';

const HERO_IMAGE_PATH = '/src/assets/images/rajasthan_exam_hero_1797011914549.jpg';

interface StudentHomeProps {
  tests: MockTest[];
  isLoading: boolean;
  firestoreStatus: 'loading' | 'connected' | 'empty' | 'error';
  firestoreError?: string;
  onStartTest: (test: MockTest) => void;
  onRefreshTests: () => void;
  onOpenAdmin: () => void;
}

export function StudentHome({
  tests,
  isLoading,
  firestoreStatus,
  firestoreError,
  onStartTest,
  onRefreshTests,
  onOpenAdmin,
}: StudentHomeProps) {
  const [boardFilter, setBoardFilter] = useState<'ALL' | ExamBoard>('ALL');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const filteredTests = useMemo(() => {
    if (boardFilter === 'ALL') return tests;
    return tests.filter((t) => t.board === boardFilter);
  }, [tests, boardFilter]);

  const totalQuestionsAcrossTests = useMemo(
    () => tests.reduce((acc, t) => acc + t.questions.length, 0),
    [tests]
  );

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Hero Split — Balanced 2-column grid with items-stretch */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="space-y-3">
            <p className="text-sm font-medium text-blue-700">
              Rajasthan Exam Prep · RPSC &amp; RSSB Previous Year Papers
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Practice Official RPSC &amp; RSSB PYQ Papers in Real Exam Conditions
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Attempt authentic Hindi and bilingual Rajasthan government exam question papers
              with a timed Testbook-style interface, question palette, official{' '}
              <span className="font-mono font-medium text-slate-800">+2 / -0.66</span> marking,
              and instant solution review.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              disabled={tests.length === 0}
              onClick={() => tests[0] && onStartTest(tests[0])}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <span>Start Latest Mock Test</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              Upload New PYQ Paper
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[220px]">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Sunlit Jaipur sandstone arch overlooking a calm study desk with an open exam booklet and fountain pen"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-blue-50 text-center">
              <BookOpen className="w-10 h-10 text-blue-700 mb-3" aria-hidden="true" />
              <p className="text-base font-semibold text-slate-900">
                QUIZ — Rajasthan Exam Prep
              </p>
              <p className="text-sm text-slate-600 mt-1">
                RPSC &amp; RSSB Official PYQ Mock Portal
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Full-width 4-column Marking & Readiness Strip */}
      <section
        aria-label="Exam portal highlights"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Correct Answer</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            +{MARKS_CORRECT.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Per right MCQ response</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Negative Marking</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {MARKS_WRONG.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">1/3rd RPSC &amp; RSSB deduction</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Deleted (*) Questions</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-700">
            Bonus
          </p>
          <p className="mt-1 text-xs text-slate-500">Zero penalty on starred keys</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Question Bank</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {tests.length} Tests
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalQuestionsAcrossTests} total PYQ items
          </p>
        </div>
      </section>

      {/* Available Mock Tests List */}
      <section id="mock-tests" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Available Mock Tests
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Fetched directly from the Firebase Firestore <span className="font-mono text-slate-700">tests</span> collection
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter tests by board"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            >
              {(['ALL', 'RSSB', 'RPSC'] as const).map((board) => (
                <button
                  key={board}
                  type="button"
                  onClick={() => setBoardFilter(board)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    boardFilter === board
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {board === 'ALL' ? 'All Boards' : board}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRefreshTests}
              disabled={isLoading}
              aria-label="Refresh mock tests from Firestore"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Transparent Firestore status notice when empty or fallback */}
        {!isLoading && firestoreStatus === 'empty' && (
          <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Your Firestore <span className="font-mono">tests</span> collection currently has no
              uploaded papers. Showing built-in sample RPSC/RSSB PYQ mock tests so you can practice
              right away.
            </span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-blue-700 font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer text-left"
            >
              Upload via Admin Panel
            </button>
          </div>
        )}

        {!isLoading && firestoreStatus === 'error' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900">
            Could not reach Firebase Firestore ({firestoreError ?? 'network error'}). Showing
            offline sample Rajasthan PYQ mock tests so you can continue practicing.
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
            {[0, 1].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-3.5 w-32 bg-slate-200 rounded" />
                <div className="h-6 w-3/4 bg-slate-200 rounded" />
                <div className="h-4 w-1/2 bg-slate-200 rounded" />
                <div className="h-10 w-32 bg-slate-200 rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No {boardFilter === 'ALL' ? '' : `${boardFilter} `}mock tests found
            </p>
            <p className="text-sm text-slate-600">
              Switch the board filter or upload a new PYQ question paper in Admin Panel.
            </p>
            {boardFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setBoardFilter('ALL')}
                className="px-4 py-2 text-sm font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Show All Tests
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5" data-testid="test-list">
            {filteredTests.map((test) => {
              const deletedCount = test.questions.filter((q) => q.isDeleted).length;
              const maxMarks = test.questions.length * MARKS_CORRECT;
              return (
                <article
                  key={test.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    {/* Zero-pill quiet metadata line */}
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                      <span className="font-semibold text-blue-700">{test.board}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {test.source === 'firestore' ? 'Published PYQ' : 'Sample PYQ'}
                      </span>
                      {deletedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {deletedCount} Deleted (*)
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">
                      {test.title}
                    </h3>

                    <dl className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-sm">
                      <div>
                        <dt className="text-xs text-slate-500 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          <span>Questions</span>
                        </dt>
                        <dd className="mt-0.5 font-semibold font-mono tabular-nums text-slate-900">
                          {test.questions.length}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          <span>Time Limit</span>
                        </dt>
                        <dd className="mt-0.5 font-semibold font-mono tabular-nums text-slate-900">
                          {test.timeMinutes} mins
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Max Marks</dt>
                        <dd className="mt-0.5 font-semibold font-mono tabular-nums text-slate-900">
                          {maxMarks}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2">
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      +2.00 correct · -0.66 wrong
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartTest(test)}
                      aria-label={`Start Test: ${test.title}`}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      <span>Start Test</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Exam Pattern & Marking Scheme Reference */}
      <section
        id="exam-pattern"
        className="border-t border-slate-200 pt-10 grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-900">
            01. Official RPSC &amp; RSSB Marking
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every correct option awards <strong className="text-slate-800">+2 marks</strong> while
            each incorrect attempt deducts{' '}
            <strong className="text-slate-800">0.66 marks (1/3rd)</strong>. Unattempted questions
            carry zero penalty.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-900">
            02. Deleted &amp; Starred (*) Keys
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Questions marked with an asterisk (<span className="font-mono">*</span>) in final
            commission keys are automatically shielded from negative marking and awarded bonus
            marks during result analysis.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-900">
            03. Bilingual &amp; Match Tables
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Devanagari Hindi and bilingual stems along with Match-the-Following (सुमेलित कीजिए)
            list tables are preserved cleanly so your practice matches the real OMR booklet.
          </p>
        </div>
      </section>
    </main>
  );
            }
