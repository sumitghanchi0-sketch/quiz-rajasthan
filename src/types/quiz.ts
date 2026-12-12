export interface MatchPair {
  left: string;
  right: string;
}

export interface Question {
  questionNumber: number;
  text: string;
  /** Optional structured Match-the-Following table rows */
  matchTable?: {
    leftHeader: string;
    rightHeader: string;
    rows: MatchPair[];
  };
  /** Exactly 4 options corresponding to A, B, C, D */
  options: [string, string, string, string];
  /** 0-indexed: 0 = A, 1 = B, 2 = C, 3 = D; -1 when isDeleted is true */
  correctIndex: number;
  /** True when official answer key marks the question as deleted / starred (*) */
  isDeleted: boolean;
  /** Optional subject or topic tag */
  subject?: string;
  /** Optional brief explanation for solution review */
  explanation?: string;
}

export type ExamBoard = 'RSSB' | 'RPSC';

export interface MockTest {
  id: string;
  title: string;
  board: ExamBoard;
  timeMinutes: number;
  questions: Question[];
  createdAt: number;
  source?: 'firestore' | 'sample';
  examYear?: string;
}

export interface QuestionAnswerState {
  selectedOption: number | null;
  markedForReview: boolean;
  visited: boolean;
}

export type PaletteStatus =
  | 'not-visited'
  | 'not-answered'
  | 'answered'
  | 'marked'
  | 'marked-answered';

export type QuestionOutcome = 'correct' | 'wrong' | 'unattempted' | 'deleted';

export interface QuestionResultDetail {
  question: Question;
  selectedOption: number | null;
  outcome: QuestionOutcome;
  marksAwarded: number;
}

export interface ExamResult {
  totalQuestions: number;
  evaluatedQuestions: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  deletedCount: number;
  totalScore: number;
  maxScore: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  details: QuestionResultDetail[];
  }
