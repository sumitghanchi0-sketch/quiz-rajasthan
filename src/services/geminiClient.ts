import type { Question } from '../types/quiz';

export async function processPaperWithGemini(examTitle: string, paper: File, answers: File): Promise<Question[]> {
  const form = new FormData();
  form.set('examTitle', examTitle);
  form.set('questionPaper', paper);
  form.set('answerKey', answers);

  const response = await fetch('/.netlify/functions/process-paper', { method: 'POST', body: form });
  const result: { questions?: Question[]; error?: string } | null = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(result?.questions)) {
    throw new Error(result?.error || 'Could not extract questions. Please try again.');
  }
  return result.questions;
}
