import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ExamBoard, MockTest } from '../types/quiz';
import { SAMPLE_TESTS } from '../data/sampleTests';
import {
  deleteTestFromFirestore,
  publishTestToFirestore,
} from '../services/firebase';
import {
  ADMIN_API_KEY_STORAGE_KEY,
  getEnvGeminiApiKey,
  processPaperWithGemini,
  resolveGeminiApiKey,
} from '../services/geminiClient';
import { formatFileSize, readFileAsBase64 } from '../utils/fileHelpers';

const ADMIN_PIN = 'SUMIT@47GHANCHI$2006';

interface AdminPanelProps {
  firestoreTests: MockTest[];
  isUnlocked: boolean;
  onUnlock: () => void;
  onLock: () => void;
  onTestsChanged: () => Promise<void>;
  onStartTest: (test: MockTest) => void;
}

export function AdminPanel({
  firestoreTests,
  isUnlocked,
  onUnlock,
  onLock,
  onTestsChanged,
  onStartTest,
}: AdminPanelProps) {
  // PIN Gate state
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Processor Form state
  const hasEnvApiKey = Boolean(getEnvGeminiApiKey());
  const [fallbackApiKey, setFallbackApiKey] = useState<string>(() => {
    try {
      return window.localStorage.getItem(ADMIN_API_KEY_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [board, setBoard] = useState<ExamBoard>('RSSB');
  const [timeMinutes, setTimeMinutes] = useState('60');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [answerKeyFile, setAnswerKeyFile] = useState<File | null>(null);
  const [answerKeyPreviewUrl, setAnswerKeyPreviewUrl] = useState<string | null>(
    null
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [processStage, setProcessStage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [publishedTest, setPublishedTest] = useState<MockTest | null>(null);

  // Existing tests management state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [manageMessage, setManageMessage] = useState<string | null>(null);
  const [isSeedingSample, setIsSeedingSample] = useState(false);

  useEffect(() => {
    if (!answerKeyFile) {
      setAnswerKeyPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(answerKeyFile);
    setAnswerKeyPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [answerKeyFile]);

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setPinError(null);
      setPinInput('');
      onUnlock();
    } else {
      setPinError('Incorrect PIN. Please enter the 4-digit Admin PIN.');
    }
  };

  const handleApiKeyChange = (value: string) => {
    setFallbackApiKey(value);
    try {
      const trimmed = value.trim();
      if (trimmed) {
        window.localStorage.setItem(ADMIN_API_KEY_STORAGE_KEY, trimmed);
      } else {
        window.localStorage.removeItem(ADMIN_API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  };

  const handleProcessAndPublish = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setPublishedTest(null);

    const trimmedTitle = examTitle.trim();
    const parsedMinutes = Number(timeMinutes);
    const activeApiKey = resolveGeminiApiKey(fallbackApiKey);

    if (!trimmedTitle) {
      setFormError('Please enter an Exam Title (e.g., "RSSB CET 2024 Shift 1").');
      return;
    }
    if (!Number.isFinite(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > 360) {
      setFormError('Please enter a valid time limit between 1 and 360 minutes.');
      return;
    }
    if (!activeApiKey) {
      setFormError(
        'Please enter a Gemini API Key below (or configure VITE_GEMINI_API_KEY in Netlify environment variables).'
      );
      return;
    }
    if (!pdfFile) {
      setFormError('Please upload the Question Paper PDF file.');
      return;
    }
    if (!answerKeyFile) {
      setFormError('Please upload the Official Answer Key image (JPG/PNG).');
      return;
    }

    setIsProcessing(true);

    try {
      setProcessStage('1/3 Converting Question Paper PDF & Answer Key image...');
      const [questionPaperBase64, answerKeyBase64] = await Promise.all([
        readFileAsBase64(pdfFile),
        readFileAsBase64(answerKeyFile),
      ]);

      setProcessStage(
        '2/3 Extracting Hindi/Bilingual MCQs & matching official keys with Gemini 3.5 Flash Lite...'
      );
      const questions = await processPaperWithGemini({
        apiKey: activeApiKey,
        examTitle: trimmedTitle,
        questionPaperBase64,
        questionPaperMimeType: pdfFile.type || 'application/pdf',
        answerKeyBase64,
        answerKeyMimeType: answerKeyFile.type || 'image/jpeg',
      });

      setProcessStage(
        `3/3 Publishing ${questions.length} extracted questions to Firebase Firestore...`
      );

      const saved = await publishTestToFirestore({
        title: trimmedTitle,
        board,
        timeMinutes: parsedMinutes,
        questions,
      });

      setPublishedTest(saved);
      setExamTitle('');
      setPdfFile(null);
      setAnswerKeyFile(null);
      await onTestsChanged();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while processing the exam paper.'
      );
    } finally {
      setIsProcessing(false);
      setProcessStage(null);
    }
  };

  const handleDeleteTest = async (testId: string) => {
    setDeletingId(testId);
    setManageMessage(null);
    try {
      await deleteTestFromFirestore(testId);
      setConfirmDeleteId(null);
      setManageMessage('Test deleted from Firebase Firestore.');
      await onTestsChanged();
    } catch (err: unknown) {
      setManageMessage(
        err instanceof Error
          ? `Delete failed: ${err.message}`
          : 'Failed to delete test from Firestore.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedSampleToFirestore = async () => {
    setIsSeedingSample(true);
    setManageMessage(null);
    try {
      const sample = SAMPLE_TESTS[0];
      await publishTestToFirestore({
        title: sample.title,
        board: sample.board,
        timeMinutes: sample.timeMinutes,
        questions: sample.questions,
        examYear: sample.examYear,
      });
      setManageMessage(
        `Published "${sample.title}" into Firebase Firestore tests collection.`
      );
      await onTestsChanged();
    } catch (err: unknown) {
      setManageMessage(
        err instanceof Error
          ? `Firestore write failed: ${err.message}`
          : 'Unable to publish sample test to Firestore.'
      );
    } finally {
      setIsSeedingSample(false);
    }
  };

  if (!isUnlocked) {
    return (
      <main className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Admin Upload Mode
            </h1>
            <p className="text-sm text-slate-600">
              Enter the 4-digit Admin PIN to process new RPSC/RSSB PYQ papers and
              manage Firestore mock tests.
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-pin-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Admin PIN
              </label>
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoComplete="off"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError(null);
                }}
                placeholder="Enter 4-digit PIN"
                className="w-full px-3.5 py-2.5 text-base font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
              {pinError && (
                <p role="alert" className="text-sm text-rose-700 font-medium">
                  {pinError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              Unlock Admin Panel
            </button>
          </form>

          <p className="text-xs text-slate-500 border-t border-slate-100 pt-4">
            Protected with Admin PIN <span className="font-mono font-semibold text-slate-700">1234</span>.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-blue-700">
            Admin Mode · Firebase Firestore &amp; Gemini 3.5 Flash Lite Processor
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            PYQ Paper Processor &amp; Test Manager
          </h1>
        </div>

        <button
          type="button"
          onClick={onLock}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Lock Admin</span>
        </button>
      </div>

      {/* Main 2-column Admin Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 cols: PDF + Answer Key Processor */}
        <section
          aria-labelledby="processor-heading"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6"
        >
          <div className="space-y-1">
            <h2
              id="processor-heading"
              className="text-lg font-bold text-slate-900"
            >
              PDF + Official Answer Key Processor
            </h2>
            <p className="text-sm text-slate-600">
              Upload a Rajasthan PYQ Question Paper PDF and Official Answer Key
              photo. Gemini 3.5 Flash Lite extracts all Hindi/bilingual MCQs, formats
              match-the-following tables, maps 0-indexed answers, flags starred (
              <span className="font-mono">*</span>) deleted questions, and
              publishes directly to Firestore.
            </p>
          </div>

          <form onSubmit={handleProcessAndPublish} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="exam-title-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Exam Title
              </label>
              <input
                id="exam-title-input"
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="e.g., RSSB CET 2024 Shift 1"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-sm font-semibold text-slate-800">
                  Exam Board
                </span>
                <div
                  role="group"
                  aria-label="Select exam board"
                  className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
                >
                  {(['RSSB', 'RPSC'] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setBoard(item)}
                      className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                        board === item
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="time-minutes-input"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Time Limit (Minutes)
                </label>
                <input
                  id="time-minutes-input"
                  type="number"
                  min={1}
                  max={360}
                  value={timeMinutes}
                  onChange={(e) => setTimeMinutes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            </div>

            {/* Question Paper PDF Upload */}
            <div className="space-y-1.5">
              <label
                htmlFor="pdf-upload-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Question Paper (PDF)
              </label>
              <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50/70 hover:bg-slate-50 transition-colors">
                <input
                  id="pdf-upload-input"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="pdf-upload-input"
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {pdfFile ? pdfFile.name : 'Choose Question Paper PDF'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {pdfFile
                          ? formatFileSize(pdfFile.size)
                          : 'Official RPSC/RSSB paper (.pdf)'}
                      </p>
                    </div>
                  </label>
                  {pdfFile && (
                    <button
                      type="button"
                      onClick={() => setPdfFile(null)}
                      className="text-xs font-semibold text-rose-700 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Official Answer Key Image Upload */}
            <div className="space-y-1.5">
              <label
                htmlFor="answer-key-upload-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Official Answer Key (Image — JPG/PNG)
              </label>
              <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50/70 hover:bg-slate-50 transition-colors space-y-3">
                <input
                  id="answer-key-upload-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png"
                  onChange={(e) => setAnswerKeyFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="answer-key-upload-input"
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
                      <ImageIcon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {answerKeyFile
                          ? answerKeyFile.name
                          : 'Choose Answer Key Image'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {answerKeyFile
                          ? formatFileSize(answerKeyFile.size)
                          : 'Official Key photo or screenshot (.jpg, .png)'}
                      </p>
                    </div>
                  </label>
                  {answerKeyFile && (
                    <button
                      type="button"
                      onClick={() => setAnswerKeyFile(null)}
                      className="text-xs font-semibold text-rose-700 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {answerKeyPreviewUrl && (
                  <img
                    src={answerKeyPreviewUrl}
                    alt="Uploaded official answer key preview"
                    className="max-h-40 rounded-lg border border-slate-200 object-contain bg-white"
                  />
                )}
              </div>
            </div>

            {/* Gemini API Key (Fallback saved in localStorage) */}
            <div className="space-y-1.5">
              <label
                htmlFor="gemini-api-key-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Gemini API Key{' '}
                <span className="font-normal text-slate-500">
                  {hasEnvApiKey
                    ? '(Optional — VITE_GEMINI_API_KEY active)'
                    : '(Saved in localStorage)'}
                </span>
              </label>
              <div className="relative">
                <input
                  id="gemini-api-key-input"
                  type={showApiKey ? 'text' : 'password'}
                  autoComplete="off"
                  value={fallbackApiKey}
                  onChange={(e) => handleApiKeyChange(e.target.value)}
                  placeholder={
                    hasEnvApiKey
                      ? 'Using VITE_GEMINI_API_KEY from build environment'
                      : 'AIzaSy...'
                  }
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((prev) => !prev)}
                  aria-label={showApiKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 rounded-md cursor-pointer"
                >
                  {showApiKey ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Calls Gemini 3.5 Flash Lite directly from the browser using{' '}
                <span className="font-mono text-slate-700">VITE_GEMINI_API_KEY</span>{' '}
                (with this input saved to <span className="font-mono text-slate-700">localStorage</span> as fallback).
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-medium"
              >
                {formError}
              </div>
            )}

            {processStage && (
              <div
                role="status"
                className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-900 flex items-center gap-2.5"
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>{processStage}</span>
              </div>
            )}

            {publishedTest && (
              <div
                role="status"
                className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5 text-emerald-900">
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-bold">
                      Published to Firestore: {publishedTest.title}
                    </p>
                    <p className="text-emerald-800 mt-0.5 tabular-nums">
                      {publishedTest.questions.length} MCQs extracted (
                      {publishedTest.questions.filter((q) => q.isDeleted).length}{' '}
                      deleted/starred) · {publishedTest.timeMinutes} mins
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartTest(publishedTest)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Published Test</span>
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer min-h-[46px]"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Processing Paper...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Process &amp; Publish Test</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right 5 cols: Manage Existing Firestore Tests */}
        <section
          aria-labelledby="manage-tests-heading"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="manage-tests-heading"
                className="text-lg font-bold text-slate-900"
              >
                Published Firestore Tests
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {firestoreTests.length} live test
                {firestoreTests.length === 1 ? '' : 's'} in{' '}
                <span className="font-mono">tests</span> collection
              </p>
            </div>
          </div>

          {manageMessage && (
            <p
              role="status"
              className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2"
            >
              {manageMessage}
            </p>
          )}

          {firestoreTests.length === 0 ? (
            <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/70 space-y-3 text-sm">
              <p className="font-semibold text-slate-900">
                No tests in Firestore yet
              </p>
              <p className="text-slate-600 text-xs leading-relaxed">
                Process a PDF + Answer Key image on the left, or publish our
                ready-made RSSB CET 2024 sample paper into your Firestore
                database to test live sync.
              </p>
              <button
                type="button"
                disabled={isSeedingSample}
                onClick={handleSeedSampleToFirestore}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSeedingSample && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>Publish Sample PYQ to Firestore</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200" data-testid="admin-test-list">
              {firestoreTests.map((test) => {
                const isConfirming = confirmDeleteId === test.id;
                const isDeleting = deletingId === test.id;
                return (
                  <li key={test.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-500 tabular-nums">
                        <span className="font-semibold text-blue-700">
                          {test.board}
                        </span>{' '}
                        · {test.questions.length} Qs · {test.timeMinutes} mins
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {test.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartTest(test)}
                        aria-label={`Preview test ${test.title}`}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                      >
                        Take Test
                      </button>

                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(test.id)}
                          aria-label={`Delete ${test.title}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteTest(test.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-md cursor-pointer disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
    }
