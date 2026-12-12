import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminAccess, isAdminLocation } from './components/AdminAccess';
import { AdminPanel } from './components/AdminPanel';
import { MockTestRunner } from './components/MockTestRunner';
import { ResultScreen } from './components/ResultScreen';
import { StudentHome } from './components/StudentHome';
import { TopNav } from './components/TopNav';
import { SAMPLE_TESTS } from './data/sampleTests';
import { fetchFirestoreTests } from './services/firebase';
import type { ExamResult, MockTest } from './types/quiz';

type ActiveView = 'student' | 'admin' | 'exam' | 'result';

export default function App() {
  const [view, setView] = useState<ActiveView>(() => isAdminLocation() ? 'admin' : 'student');
  const [firestoreTests, setFirestoreTests] = useState<MockTest[]>([]);
  const [firestoreStatus, setFirestoreStatus] = useState<
    'loading' | 'connected' | 'empty' | 'error'
  >('loading');
  const [firestoreError, setFirestoreError] = useState<string | undefined>(
    undefined
  );

  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [examAttemptKey, setExamAttemptKey] = useState(0);

  const loadTests = useCallback(async () => {
    setFirestoreStatus('loading');
    setFirestoreError(undefined);
    const response = await fetchFirestoreTests();
    setFirestoreTests(response.tests);
    setFirestoreStatus(response.status);
    setFirestoreError(response.errorMessage);
  }, []);

  useEffect(() => {
    void loadTests();
  }, [loadTests]);

  useEffect(() => {
    const handlePopState = () => setView(isAdminLocation() ? 'admin' : 'student');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const availableTests = useMemo(() => {
    return firestoreTests.length > 0 ? firestoreTests : SAMPLE_TESTS;
  }, [firestoreTests]);

  // Support ?autostart=1 for direct exam entry during automated checks
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!isAdminLocation() && params.get('autostart') === '1' && !activeTest && availableTests.length > 0) {
      setActiveTest(availableTests[0]);
      setExamResult(null);
      setView('exam');
    }
  }, [activeTest, availableTests]);

  const handleStartTest = (test: MockTest) => {
    if (isAdminLocation()) window.history.pushState(null, '', '/');
    setActiveTest(test);
    setExamResult(null);
    setExamAttemptKey((k) => k + 1);
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateStudent = (sectionId?: string) => {
    if (isAdminLocation()) window.history.pushState(null, '', '/');
    setView('student');
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleNavigateAdmin = () => {
    if (!isAdminLocation()) window.history.pushState(null, '', '/admin');
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleExamComplete = (result: ExamResult) => {
    setExamResult(result);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRetake = () => {
    if (!activeTest) return;
    setExamResult(null);
    setExamAttemptKey((k) => k + 1);
    setView('exam');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (view === 'exam' && activeTest) {
    return (
      <MockTestRunner
        key={`${activeTest.id}-${examAttemptKey}`}
        test={activeTest}
        onComplete={handleExamComplete}
        onExit={() => setView('student')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        mode={view === 'admin' ? 'admin' : 'student'}
        onNavigateStudent={handleNavigateStudent}
        onNavigateAdmin={handleNavigateAdmin}
        onStartPrimaryTest={() => {
          if (availableTests[0]) handleStartTest(availableTests[0]);
        }}
        hasTests={availableTests.length > 0}
      />

      <div className="flex-1">
        {view === 'student' && (
          <StudentHome
            tests={availableTests}
            isLoading={firestoreStatus === 'loading'}
            firestoreStatus={firestoreStatus}
            firestoreError={firestoreError}
            onStartTest={handleStartTest}
            onRefreshTests={loadTests}
            onOpenAdmin={handleNavigateAdmin}
          />
        )}

        {view === 'result' && activeTest && examResult && (
          <ResultScreen
            test={activeTest}
            result={examResult}
            onRetake={handleRetake}
            onBackHome={() => handleNavigateStudent('mock-tests')}
          />
        )}

        {view === 'admin' && (
          <AdminAccess>
            {(signOut) => (
              <AdminPanel
                firestoreTests={firestoreTests}
                onSignOut={signOut}
                onTestsChanged={loadTests}
                onStartTest={handleStartTest}
              />
            )}
          </AdminAccess>
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            QUIZ — Rajasthan Exam Prep · RPSC &amp; RSSB PYQ Mock Portal
          </p>
          <p>Official marking scheme: +2.00 correct · -0.66 wrong · Deleted (*) bonus</p>
        </div>
      </footer>
    </div>
  );  
}
            
