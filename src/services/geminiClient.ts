import { GoogleGenAI, Type } from '@google/genai';
import type { Question } from '../types/quiz';
import { parseExtractedQuestionsJson } from '../utils/testParser';

export const GEMINI_MODEL_NAME = 'gemini-3.5-flash-lite';
export const ADMIN_API_KEY_STORAGE_KEY = 'quiz_rajasthan_gemini_api_key';

const EXTRACTION_SYSTEM_INSTRUCTION = `You are an expert Rajasthan competitive examination paper digitizer specializing in RPSC and RSSB Previous Year Question (PYQ) papers and official answer keys.

Your task:
1. Extract ALL Multiple Choice Questions (MCQs) from the uploaded Question Paper PDF in Hindi (or bilingual Hindi + English if the paper is bilingual).
2. Preserve exact question numbers and all 4 options (A, B, C, D) in order without adding option letter prefixes inside the option text unless part of a code (like "a-2, b-1").
3. For any "Match the Following" (सुमेलित कीजिए) questions, populate the structured matchTable field cleanly with leftHeader, rightHeader, and rows [{ left, right }]. Omit matchTable for regular questions.
4. Carefully read the uploaded Official Answer Key image. Match each question number to its official correct option index:
   - 0 for A
   - 1 for B
   - 2 for C
   - 3 for D
5. If the Official Answer Key marks a question as deleted, starred (*), X, or cancelled, set isDeleted: true and correctIndex: -1.
6. Return ONLY a valid JSON object matching the schema with a "questions" array.`;

export function getEnvGeminiApiKey(): string {
  return (import.meta.env.VITE_GEMINI_API_KEY ?? '').trim();
}

export function resolveGeminiApiKey(fallbackInputKey: string): string {
  const envKey = getEnvGeminiApiKey();
  const manualKey = fallbackInputKey.trim();
  return envKey || manualKey;
}

export interface ProcessPaperParams {
  apiKey: string;
  examTitle: string;
  questionPaperBase64: string;
  questionPaperMimeType: string;
  answerKeyBase64: string;
  answerKeyMimeType: string;
}

export async function processPaperWithGemini(
  params: ProcessPaperParams
): Promise<Question[]> {
  const trimmedKey = params.apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      'Missing Gemini API Key. Configure VITE_GEMINI_API_KEY or enter your key in the Admin Panel.'
    );
  }

  const ai = new GoogleGenAI({ apiKey: trimmedKey });

  const pdfPart = {
    inlineData: {
      mimeType: params.questionPaperMimeType || 'application/pdf',
      data: params.questionPaperBase64,
    },
  };

  const answerKeyPart = {
    inlineData: {
      mimeType: params.answerKeyMimeType || 'image/jpeg',
      data: params.answerKeyBase64,
    },
  };

  const promptPart = {
    text: `Process this RPSC/RSSB exam paper titled "${params.examTitle.trim()}" along with its Official Answer Key image.
Extract every MCQ cleanly in Hindi (or bilingual if both languages appear), map every question number to its 0-indexed answer (0=A, 1=B, 2=C, 3=D) from the Answer Key image, format any match-the-following tables cleanly in matchTable, and set isDeleted: true (correctIndex: -1) for any deleted or starred (*) questions.
Return ONLY the valid JSON object.`,
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_NAME,
    contents: {
      parts: [pdfPart, answerKeyPart, promptPart],
    },
    config: {
      systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionNumber: { type: Type.INTEGER },
                text: { type: Type.STRING },
                subject: { type: Type.STRING },
                matchTable: {
                  type: Type.OBJECT,
                  properties: {
                    leftHeader: { type: Type.STRING },
                    rightHeader: { type: Type.STRING },
                    rows: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          left: { type: Type.STRING },
                          right: { type: Type.STRING },
                        },
                        required: ['left', 'right'],
                      },
                    },
                  },
                  required: ['leftHeader', 'rightHeader', 'rows'],
                },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correctIndex: { type: Type.INTEGER },
                isDeleted: { type: Type.BOOLEAN },
                explanation: { type: Type.STRING },
              },
              required: [
                'questionNumber',
                'text',
                'options',
                'correctIndex',
                'isDeleted',
              ],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error(
      'Gemini 3.5 Flash Lite returned an empty response. Please check the uploaded files and retry.'
    );
  }

  return parseExtractedQuestionsJson(rawText);
}
