interface TopNavProps {
  mode: 'student' | 'admin';
  onNavigateStudent: (sectionId?: string) => void;
  onNavigateAdmin: () => void;
  onStartPrimaryTest: () => void;
  hasTests: boolean;
}

export function TopNav({
  mode,
  onNavigateStudent,
  onNavigateAdmin,
  onStartPrimaryTest,
  hasTests,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigateStudent()}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 rounded-sm cursor-pointer"
        >
          QUIZ
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigateStudent('mock-tests')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'student'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Mock Tests
          </button>
          <button
            type="button"
            onClick={() => onNavigateStudent('exam-pattern')}
            className="hidden sm:inline-block whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Marking Scheme
          </button>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'admin'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Admin Panel
          </button>
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="shrink-0">
          {mode === 'student' ? (
            <button
              type="button"
              disabled={!hasTests}
              onClick={onStartPrimaryTest}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Start Practice
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateStudent()}
              className="px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Student View
            </button>
          )}
        </div>
      </div>
    </header>
  );
            }
