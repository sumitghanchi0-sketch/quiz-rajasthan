import { initializeApp, getApps } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  type DocumentData,
} from 'firebase/firestore';
import type { ExamBoard, MockTest, Question } from '../types/quiz';

const firebaseConfig = {
  apiKey: 'AIzaSyB-hEbmgZlNDovsqmeJA-nYv1WF5Bhr14o',
  authDomain: 'rpsc-rssb-old-paper.firebaseapp.com',
  projectId: 'rpsc-rssb-old-paper',
  storageBucket: 'rpsc-rssb-old-paper.firebasestorage.app',
  messagingSenderId: '795936480495',
  appId: '1:795936480495:web:f34448a1407a59e5f48f1a',
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);

const TESTS_COLLECTION = 'tests';

function inferBoard(title: string, rawBoard?: unknown): ExamBoard {
  if (rawBoard === 'RPSC' || rawBoard === 'RSSB') {
    return rawBoard;
  }
  const upper = title.toUpperCase();
  if (upper.includes('RPSC') || upper.includes('RAS') || upper.includes('GRADE')) {
    return 'RPSC';
  }
  return 'RSSB';
}

function normalizeQuestion(raw: Record<string, unknown>, index: number): Question {
  const rawOptions = Array.isArray(raw.options)
    ? raw.options.map((o) => String(o ?? ''))
    : ['Option A', 'Option B', 'Option C', 'Option D'];

  const options: [string, string, string, string] = [
    rawOptions[0] ?? 'Option A',
    rawOptions[1] ?? 'Option B',
    rawOptions[2] ?? 'Option C',
    rawOptions[3] ?? 'Option D',
  ];

  const isDeleted = Boolean(raw.isDeleted);
  const rawCorrect = Number(raw.correctIndex);
  const correctIndex =
    isDeleted || !Number.isInteger(rawCorrect) || rawCorrect < 0 || rawCorrect > 3
      ? isDeleted
        ? -1
        : 0
      : rawCorrect;

  const normalized: Question = {
    questionNumber:
      Number.isInteger(Number(raw.questionNumber)) && Number(raw.questionNumber) > 0
        ? Number(raw.questionNumber)
        : index + 1,
    text: String(raw.text ?? raw.question ?? ''),
    options,
    correctIndex,
    isDeleted,
  };

  if (raw.matchTable && typeof raw.matchTable === 'object') {
    const mt = raw.matchTable as {
      leftHeader?: unknown;
      rightHeader?: unknown;
      rows?: Array<{ left?: unknown; right?: unknown }>;
    };
    if (Array.isArray(mt.rows) && mt.rows.length > 0) {
      normalized.matchTable = {
        leftHeader: String(mt.leftHeader ?? 'सूची-I'),
        rightHeader: String(mt.rightHeader ?? 'सूची-II'),
        rows: mt.rows.map((r) => ({
          left: String(r.left ?? ''),
          right: String(r.right ?? ''),
        })),
      };
    }
  }

  if (typeof raw.subject === 'string' && raw.subject.trim()) {
    normalized.subject = raw.subject.trim();
  }
  if (typeof raw.explanation === 'string' && raw.explanation.trim()) {
    normalized.explanation = raw.explanation.trim();
  }

  return normalized;
}

function mapDocToMockTest(id: string, data: DocumentData): MockTest {
  const title = String(data.title ?? data.examName ?? data.name ?? 'Untitled Mock Test');
  const timeMinutes = Number(data.timeMinutes ?? data.timeLimit ?? 60) || 60;
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const questions = rawQuestions.map((q, idx) =>
    normalizeQuestion((q ?? {}) as Record<string, unknown>, idx)
  );

  let createdAt = Date.now();
  if (typeof data.createdAt === 'number') {
    createdAt = data.createdAt;
  } else if (data.createdAt && typeof data.createdAt.toMillis === 'function') {
    createdAt = data.createdAt.toMillis();
  }

  return {
    id,
    title,
    board: inferBoard(title, data.board),
    timeMinutes,
    questions,
    createdAt,
    source: 'firestore',
    examYear: typeof data.examYear === 'string' ? data.examYear : undefined,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Firestore request timed out.'));
    }, ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export interface FetchTestsResponse {
  tests: MockTest[];
  status: 'connected' | 'empty' | 'error';
  errorMessage?: string;
}

export async function fetchFirestoreTests(): Promise<FetchTestsResponse> {
  try {
    const snapshot = await withTimeout(getDocs(collection(db, TESTS_COLLECTION)), 3500);
    const tests: MockTest[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapDocToMockTest(docSnap.id, docSnap.data());
      if (mapped.questions.length > 0) {
        tests.push(mapped);
      }
    });
    tests.sort((a, b) => b.createdAt - a.createdAt);

    return {
      tests,
      status: tests.length > 0 ? 'connected' : 'empty',
    };
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : 'Unable to reach Firebase Firestore.';
    return {
      tests: [],
      status: 'error',
      errorMessage,
    };
  }
}

export interface CreateMockTestPayload {
  title: string;
  board: ExamBoard;
  timeMinutes: number;
  questions: Question[];
  examYear?: string;
}

export async function publishTestToFirestore(
  payload: CreateMockTestPayload
): Promise<MockTest> {
  const createdAt = Date.now();
  const docPayload = {
    title: payload.title.trim(),
    board: payload.board,
    timeMinutes: payload.timeMinutes,
    totalQuestions: payload.questions.length,
    questions: payload.questions,
    createdAt,
    ...(payload.examYear ? { examYear: payload.examYear } : {}),
  };

  const docRef = await withTimeout(
    addDoc(collection(db, TESTS_COLLECTION), docPayload),
    10000
  );

  return {
    id: docRef.id,
    title: docPayload.title,
    board: docPayload.board,
    timeMinutes: docPayload.timeMinutes,
    questions: docPayload.questions,
    createdAt,
    source: 'firestore',
    examYear: payload.examYear,
  };
}

export async function deleteTestFromFirestore(testId: string): Promise<void> {
  await withTimeout(deleteDoc(doc(db, TESTS_COLLECTION, testId)), 8000);
}
