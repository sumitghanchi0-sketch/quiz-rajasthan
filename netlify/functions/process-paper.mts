import { GoogleGenAI, Type } from '@google/genai';
import { getUser } from '@netlify/identity';
import { MAX_PAPER_UPLOAD_BYTES } from '../../src/utils/fileHelpers.ts';
import { parseExtractedQuestionsJson } from '../../src/utils/testParser.ts';

const GEMINI_MODEL_NAME = 'gemini-3.5-flash-lite';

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

export default async function processPaper(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers });

  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  }

  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return fail('This request must come from the admin panel.', 403);
  }
  const user = await getUser();
  if (!user) return fail('Please sign in again before processing a paper.', 401);
  if (!user.roles?.includes('admin')) return fail('This account does not have admin access.', 403);

  if (request.headers.get('Content-Type')?.split(';')[0].toLowerCase() !== 'multipart/form-data') {
    return fail('Upload the exam paper and answer key together.', 415);
  }
  const form = await request.formData().catch(() => null);
  const title = form?.get('examTitle');
  const paper = form?.get('questionPaper');
  const answers = form?.get('answerKey');
  if (typeof title !== 'string' || !title.trim() || !(paper instanceof File) || !(answers instanceof File)) {
    return fail('Provide an exam title, question paper PDF, and answer key image.', 400);
  }
  if (!paper.size || paper.type !== 'application/pdf' || !answers.size ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(answers.type)) {
    return fail('Upload a PDF question paper and a JPG, PNG, or WebP answer key.', 400);
  }
  if (paper.size + answers.size > MAX_PAPER_UPLOAD_BYTES) {
    return fail('The question paper and answer key must total 4 MB or less.', 413);
  }

  const apiKey = process.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey) return fail('Gemini is not configured for this deploy.', 503);

  try {
    const questions = await extractQuestions(title.trim(), paper, answers, apiKey);
    return Response.json({ questions }, { headers });
  } catch {
    return fail('Could not extract questions. Check the uploaded files and try again.', 502);
  }
}

async function extractQuestions(examTitle: string, paper: File, answers: File, apiKey: string) {
  const ai = new GoogleGenAI({ apiKey });
  const [paperBytes, answerBytes] = await Promise.all([paper.arrayBuffer(), answers.arrayBuffer()]);

  const pdfPart = {
    inlineData: {
      mimeType: paper.type,
      data: Buffer.from(paperBytes).toString('base64'),
    },
  };

  const answerKeyPart = {
    inlineData: {
      mimeType: answers.type,
      data: Buffer.from(answerBytes).toString('base64'),
    },
  };

  const promptPart = {
    text: `Process this RPSC/RSSB exam paper titled "${examTitle}" along with its Official Answer Key image.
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
