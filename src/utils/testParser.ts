import type { MatchPair, Question } from '../types/quiz';

interface RawQuestionInput {
  questionNumber?: unknown;
  text?: unknown;
  question?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  correctAnswer?: unknown;
  isDeleted?: unknown;
  subject?: unknown;
  explanation?: unknown;
  matchTable?: {
    leftHeader?: unknown;
    rightHeader?: unknown;
    rows?: unknown;
  };
}

const LETTER_TO_INDEX: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
};

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

function normalizeCorrectIndex(rawIndex: unknown, rawAnswer: unknown): {
  correctIndex: number;
  inferredDeleted: boolean;
} {
  if (typeof rawAnswer === 'string') {
    const cleaned = rawAnswer.trim().toUpperCase();
    if (cleaned === '*' || cleaned === 'DELETED' || cleaned === 'X' || cleaned === 'BONUS') {
      return { correctIndex: -1, inferredDeleted: true };
    }
    if (cleaned in LETTER_TO_INDEX) {
      return { correctIndex: LETTER_TO_INDEX[cleaned], inferredDeleted: false };
    }
  }

  if (typeof rawIndex === 'number' && Number.isInteger(rawIndex)) {
    if (rawIndex >= 0 && rawIndex <= 3) {
      return { correctIndex: rawIndex, inferredDeleted: false };
    }
    if (rawIndex === -1) {
      return { correctIndex: -1, inferredDeleted: true };
    }
  }

  if (typeof rawIndex === 'string') {
    const cleaned = rawIndex.trim().toUpperCase();
    if (cleaned === '*' || cleaned === 'DELETED' || cleaned === '-1') {
      return { correctIndex: -1, inferredDeleted: true };
    }
    if (cleaned in LETTER_TO_INDEX) {
      return { correctIndex: LETTER_TO_INDEX[cleaned], inferredDeleted: false };
    }
    const parsedNum = Number(cleaned);
    if (Number.isInteger(parsedNum) && parsedNum >= 0 && parsedNum <= 3) {
      return { correctIndex: parsedNum, inferredDeleted: false };
    }
  }

  return { correctIndex: 0, inferredDeleted: false };
}

function normalizeMatchTable(
  rawTable: RawQuestionInput['matchTable']
): Question['matchTable'] | undefined {
  if (!rawTable || typeof rawTable !== 'object' || !Array.isArray(rawTable.rows)) {
    return undefined;
  }

  const rows: MatchPair[] = rawTable.rows
    .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object'))
    .map((row) => ({
      left: String(row.left ?? '').trim(),
      right: String(row.right ?? '').trim(),
    }))
    .filter((row) => row.left.length > 0 || row.right.length > 0);

  if (rows.length === 0) {
    return undefined;
  }

  return {
    leftHeader: String(rawTable.leftHeader ?? 'सूची-I (List-I)').trim(),
    rightHeader: String(rawTable.rightHeader ?? 'सूची-II (List-II)').trim(),
    rows,
  };
}

/**
 * Parses raw text output from Gemini into a strictly normalized Question[] list.
 * Throws descriptive errors if JSON is malformed or yields zero valid MCQs.
 */
export function parseExtractedQuestionsJson(rawText: string): Question[] {
  const cleaned = stripCodeFences(rawText);
  let parsed: unknown;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Attempt recovery by extracting the outermost JSON object or array
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    } else {
      throw new Error('Model response was not valid JSON. Please retry processing.');
    }
  }

  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)
      ? ((parsed as { questions: unknown[] }).questions)
      : [];

  if (list.length === 0) {
    throw new Error('No multiple-choice questions could be extracted from the uploaded files.');
  }

  const normalized: Question[] = [];

  for (let idx = 0; idx < list.length; idx++) {
    const item = list[idx] as RawQuestionInput;
    if (!item || typeof item !== 'object') continue;

    const text = String(item.text ?? item.question ?? '').trim();
    if (!text) continue;

    const rawOptions = Array.isArray(item.options) ? item.options.map((o) => String(o ?? '').trim()) : [];
    const options: [string, string, string, string] = [
      rawOptions[0] || 'Option A',
      rawOptions[1] || 'Option B',
      rawOptions[2] || 'Option C',
      rawOptions[3] || 'Option D',
    ];

    const { correctIndex, inferredDeleted } = normalizeCorrectIndex(
      item.correctIndex,
      item.correctAnswer
    );
    const isDeleted = Boolean(item.isDeleted) || inferredDeleted;

    const parsedNum = Number(item.questionNumber);
    const questionNumber =
      Number.isInteger(parsedNum) && parsedNum > 0 ? parsedNum : normalized.length + 1;

    const matchTable = normalizeMatchTable(item.matchTable);

    const questionObj: Question = {
      questionNumber,
      text,
      options,
      correctIndex: isDeleted ? -1 : correctIndex,
      isDeleted,
    };

    if (matchTable) {
      questionObj.matchTable = matchTable;
    }
    if (typeof item.subject === 'string' && item.subject.trim()) {
      questionObj.subject = item.subject.trim();
    }
    if (typeof item.explanation === 'string' && item.explanation.trim()) {
      questionObj.explanation = item.explanation.trim();
    }

    normalized.push(questionObj);
  }

  if (normalized.length === 0) {
    throw new Error('Extracted questions were empty after validation.');
  }

  return normalized;
      }
