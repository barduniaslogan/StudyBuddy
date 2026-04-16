import { Question, QuestionType } from './types';

export async function generateQuestionsAI(
  text: string,
  modes: QuestionType[],
  count: number,
  diff: string,
  apiKey: string,
  model: string
): Promise<Question[]> {
  const modeDescriptions: Record<string, string> = {
    mcq: 'multiple choice — include "options" array of exactly 4 strings',
    short: 'short answer',
    fill: 'fill in the blank',
    tf: 'true/false — include "options": ["True","False"]',
    calc: 'calculation or math problem',
  };

  const modesList = modes.map((m) => `"${m}" (${modeDescriptions[m] || m})`).join(', ');

  const systemPrompt = `You are an expert quiz generator. Return ONLY a valid JSON array — no markdown fences, no explanation, no extra text. Each element is a question object.

Your questions must follow these rules:
1. SELF-CONTAINED: Every question must include all context needed to answer it. Never say "according to the passage above", "as shown in the figure", or "as mentioned" — embed the relevant details directly in the question prompt.
2. SPECIFIC: Use concrete details from the material — names, amounts, dates, account names, formulas. Avoid vague wording like "recognize the transaction" or "record the entry."
3. SCENARIO-BASED where appropriate: For accounting, finance, or process questions, describe a specific scenario (e.g. "A company paid $2,400 on Jan 1 for a 12-month insurance policy. What is the adjusting entry on Jan 31?") rather than asking abstractly.
4. SMART QUESTION TYPES: For journal entry or accounting entry questions, use "short" or "fill" type — NOT "mcq" — because listing full journal entries as options is unwieldy. Use "mcq" for concept questions where 4 distinct options make sense.
5. PLAUSIBLE DISTRACTORS: MCQ wrong answers must be realistic mistakes a student might make, not random words.
6. IGNORE META-CONTENT: Do NOT generate questions about exam logistics, format, or structure — things like number of questions, point values, time limits, allowed materials, exam dates, or grading breakdowns. Only generate questions about the actual subject matter being studied.`;

  const userPrompt = `Generate exactly ${count} study questions from the material below.

Each question must have:
- "type": one of ${modes.map((m) => `"${m}"`).join(' | ')}
- "prompt": the question text — self-contained, specific, with all context embedded
- "answer": the correct answer as a plain string
- "options": array of strings — required for "mcq" (4 plausible options) and "tf" (["True","False"]); omit for others

Mix the question types thoughtfully: ${modesList}
Difficulty: ${diff}

Study material:
${text.slice(0, 14000)}`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as any;
    throw new Error(err?.error?.message || `OpenAI error ${res.status}`);
  }

  const data = await res.json() as any;
  const raw: string = data.choices?.[0]?.message?.content || '';
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

  let parsed: any[];
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('AI returned invalid JSON. Try again or use local generation.');
  }

  if (!Array.isArray(parsed)) throw new Error('AI response was not a question array.');

  return parsed
    .filter((q) => q && q.prompt && q.answer && q.type)
    .map((q, i) => ({
      ...q,
      id: `q_ai_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
    }));
}

export async function testApiKey(key: string): Promise<{ ok: boolean; message: string }> {
  try {
    const r = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (r.ok) return { ok: true, message: 'Connection successful! Key is valid.' };
    const e = await r.json().catch(() => ({})) as any;
    return { ok: false, message: e?.error?.message || `API error (status ${r.status})` };
  } catch {
    return { ok: false, message: 'Network error — check your internet connection.' };
  }
}
