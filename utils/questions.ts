import { Question, QuestionType, QuestionContext } from './types';

const STOPWORDS = new Set(
  'a,an,the,of,and,or,but,if,then,else,when,at,by,for,with,about,against,between,into,through,during,before,after,above,below,to,from,up,down,in,on,off,over,under,again,further,is,are,was,were,be,been,being,have,has,had,having,do,does,did,doing,this,that,these,those,i,you,he,she,it,we,they,them,his,her,its,our,their,my,your,as,not,no,nor,so,too,very,can,will,just,than,also,such,what,which,who,whom,where,why,how,all,any,each,few,more,most,other,some,only,own,same,s,t,don,should,now,one,two,three,there,here,because,while,although,though,however,therefore,thus,hence'.split(',')
);

export function splitSentences(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean
    .split(/(?<=[.!?])\s+(?=[A-Z""'(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 22 && s.length < 360);
}

// Returns true if a block looks like exam logistics/format rather than study content
export function isPreambleBlock(block: string): boolean {
  const lower = block.toLowerCase();
  if (block.length > 800) return false;
  const patterns = [
    /\b(exam|test|quiz)\s+(format|structure|overview|breakdown|outline|information|info|details)\b/,
    /\b(number|#)\s+of\s+(questions|points|marks)\b/,
    /\b\d+\s+(multiple[\s-]choice|true[\s/]false|short[\s-]answer|essay|fill[\s-]in)\s+(questions?|items?|points?)\b/,
    /\b(worth|weighted?|accounts?\s+for)\s+\d+\s*(%|percent|points?|marks?)\b/,
    /\b(closed|open)[\s-]book\b/,
    /\btime\s+(limit|allowed|permitted)\b/,
    /\b(calculator|formula\s+sheet|cheat\s+sheet)\s+(allowed|permitted|provided|required)\b/,
    /\bexam\s+(date|time|room|location|duration)\b/,
    /\bsection\s+[a-z1-9]\s*[:\-–]\s*(multiple|short|true|essay|fill)/i,
    /\btotal\s+(marks?|points?|questions?)\s*[:\-–]?\s*\d+\b/,
  ];
  const matches = patterns.filter((re) => re.test(lower)).length;
  return matches >= 2 || (matches >= 1 && block.length < 300);
}

export function splitSections(text: string): string[] {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length <= 1) {
    const sents = splitSentences(text);
    const out: string[] = [];
    let cur = '';
    sents.forEach((s) => {
      if ((cur + ' ' + s).length > 600 && cur) { out.push(cur); cur = s; }
      else cur = cur ? cur + ' ' + s : s;
    });
    if (cur) out.push(cur);
    return out.length ? out : [text];
  }
  return blocks;
}

function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s\-']/g, ' ').split(/\s+/).filter(Boolean);
}

function buildVocab(sentences: string[]) {
  const freq: Record<string, number> = {};
  const docCount: Record<string, number> = {};
  sentences.forEach((s) => {
    const seen = new Set<string>();
    tokenize(s).forEach((w) => {
      freq[w] = (freq[w] || 0) + 1;
      if (!seen.has(w)) { docCount[w] = (docCount[w] || 0) + 1; seen.add(w); }
    });
  });
  return { freq, docCount };
}

function wordScore(w: string, freq: Record<string, number>): number {
  if (STOPWORDS.has(w)) return 0;
  if (w.length < 4) return 0;
  if (/^\d+$/.test(w)) return 0;
  return (freq[w] || 0) * Math.log(1 + w.length);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uniq<T>(arr: T[]): T[] { return [...new Set(arr)]; }

function pickKeyword(sentence: string, vocab: ReturnType<typeof buildVocab>) {
  const words = sentence.split(/\s+/);
  const cands: { raw: string; lower: string; idx: number; score: number }[] = [];
  words.forEach((raw, idx) => {
    const w = raw.replace(/[^A-Za-z0-9\-']/g, '');
    if (!w) return;
    const lw = w.toLowerCase();
    if (STOPWORDS.has(lw) || w.length < 4) return;
    const capital = /^[A-Z]/.test(w) && idx !== 0;
    const score = wordScore(lw, vocab.freq) + (capital ? 3 : 0);
    if (score > 0) cands.push({ raw: w, lower: lw, idx, score });
  });
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  return cands[Math.floor(Math.random() * Math.min(3, cands.length))];
}

function smartDistractors(target: string, pool: string[], vocab: ReturnType<typeof buildVocab>, n = 3): string[] {
  const targetDf = vocab.docCount[target.toLowerCase()] || 1;
  const scored = pool
    .filter((w) => w.toLowerCase() !== target.toLowerCase())
    .map((w) => {
      const df = vocab.docCount[w.toLowerCase()] || 1;
      const lenDiff = Math.abs(w.length - target.length);
      const dfDiff = Math.abs(Math.log(df) - Math.log(targetDf));
      return { w, score: dfDiff + lenDiff * 0.2 };
    })
    .sort((a, b) => a.score - b.score);
  const picked: string[] = [];
  for (const { w } of scored) {
    if (picked.length >= n) break;
    if (picked.some((p) => p.toLowerCase() === w.toLowerCase())) continue;
    picked.push(w);
  }
  while (picked.length < n) picked.push('none of these');
  return picked;
}

function sentenceContext(sentence: string, all: string[]): QuestionContext {
  const idx = all.indexOf(sentence);
  if (idx === -1) return { before: '', target: sentence, after: '' };
  return { before: all[idx - 1] || '', target: sentence, after: all[idx + 1] || '' };
}

function genMCQ(sentence: string, vocab: ReturnType<typeof buildVocab>, pool: string[], all: string[]): Question | null {
  const kw = pickKeyword(sentence, vocab);
  if (!kw) return null;
  const re = new RegExp(`\\b${kw.raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  const blanked = sentence.replace(re, '_____');
  if (blanked === sentence) return null;
  const options = shuffle([kw.raw, ...smartDistractors(kw.raw, pool, vocab, 3)]);
  return { id: '', type: 'mcq', prompt: `Fill in the blank: "${blanked}"`, options, answer: kw.raw, context: sentenceContext(sentence, all) };
}

function genShort(sentence: string, vocab: ReturnType<typeof buildVocab>, all: string[]): Question | null {
  const kw = pickKeyword(sentence, vocab);
  if (!kw) return null;
  const re = new RegExp(`\\b${kw.raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  const blanked = sentence.replace(re, '______');
  if (blanked === sentence) return null;
  return { id: '', type: 'short', prompt: `What word completes this sentence?\n\n"${blanked}"`, answer: kw.raw, context: sentenceContext(sentence, all) };
}

function genFill(sentence: string, vocab: ReturnType<typeof buildVocab>, all: string[]): Question | null {
  const kw = pickKeyword(sentence, vocab);
  if (!kw) return null;
  const re = new RegExp(`\\b${kw.raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  const blanked = sentence.replace(re, '_____');
  if (blanked === sentence) return null;
  return { id: '', type: 'fill', prompt: `Fill in the blank:\n\n"${blanked}"`, answer: kw.raw, context: sentenceContext(sentence, all) };
}

function genTF(sentence: string, all: string[]): Question {
  const ctx = sentenceContext(sentence, all);
  if (Math.random() >= 0.5) {
    return { id: '', type: 'tf', prompt: `True or false?\n\n"${sentence}"`, options: ['True', 'False'], answer: 'True', context: ctx };
  }
  const words = sentence.split(/\s+/);
  const cands = words.map((w, i) => ({ w, i })).filter(({ w }) => {
    const lw = w.replace(/[^A-Za-z]/g, '').toLowerCase();
    return lw.length >= 4 && !STOPWORDS.has(lw);
  });
  if (!cands.length) return { id: '', type: 'tf', prompt: `True or false?\n\n"${sentence}"`, options: ['True', 'False'], answer: 'True', context: ctx };
  const swap = cands[Math.floor(Math.random() * cands.length)];
  const others: string[] = [];
  all.forEach((s) => {
    if (s === sentence) return;
    s.split(/\s+/).forEach((w) => {
      const lw = w.replace(/[^A-Za-z]/g, '').toLowerCase();
      if (lw.length >= 4 && !STOPWORDS.has(lw) && lw !== swap.w.toLowerCase()) {
        others.push(w.replace(/[^A-Za-z\-']/g, ''));
      }
    });
  });
  if (!others.length) return { id: '', type: 'tf', prompt: `True or false?\n\n"${sentence}"`, options: ['True', 'False'], answer: 'True', context: ctx };
  const repl = others[Math.floor(Math.random() * others.length)];
  const falsified = words.map((w, i) => (i === swap.i ? repl : w)).join(' ');
  return { id: '', type: 'tf', prompt: `True or false?\n\n"${falsified}"`, options: ['True', 'False'], answer: 'False', context: ctx };
}

function genCalc(sentence: string, difficulty: string): Question {
  const nums = (sentence || '').match(/-?\d+(\.\d+)?/g);
  if (nums && nums.length >= 2) {
    const a = parseFloat(nums[0]), b = parseFloat(nums[1]);
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    const res = op === '+' ? a + b : op === '-' ? a - b : a * b;
    return { id: '', type: 'calc', prompt: `Your notes mention ${a} and ${b}. What is ${a} ${op} ${b}?`, answer: String(+res.toFixed(4)).replace(/\.?0+$/, '') };
  }
  const range = difficulty === 'easy' ? 12 : difficulty === 'hard' ? 120 : 40;
  const a = Math.floor(Math.random() * range) + 1;
  const b = Math.floor(Math.random() * range) + 1;
  const ops = difficulty === 'easy' ? ['+', '-'] : difficulty === 'hard' ? ['+', '-', '×', '÷'] : ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let res: number, pa = a, pb = b;
  if (op === '+') res = a + b;
  else if (op === '-') { pa = Math.max(a, b); pb = Math.min(a, b); res = pa - pb; }
  else if (op === '×') res = a * b;
  else { pa = a * b; pb = b; res = a; }
  return { id: '', type: 'calc', prompt: `Calculation: What is ${pa} ${op} ${pb}?`, answer: String(res) };
}

export function generateQuestions(text: string, modes: QuestionType[], count: number, diff: string): Question[] {
  const sentences = splitSentences(text);
  if (!sentences.length && !modes.includes('calc')) {
    throw new Error('Not enough text. Add more material or enable Calculation mode.');
  }
  const vocab = buildVocab(sentences);
  const pool = uniq(
    sentences.flatMap((s) => s.split(/\s+/).map((w) => w.replace(/[^A-Za-z0-9\-']/g, '')))
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w.toLowerCase()))
  );
  const out: Question[] = [];
  const shuffled = shuffle(sentences);
  let si = 0, attempts = 0;
  while (out.length < count && attempts < count * 25) {
    attempts++;
    const mode = modes[Math.floor(Math.random() * modes.length)];
    const sent = shuffled[si % Math.max(1, shuffled.length)];
    si++;
    let q: Question | null = null;
    if (mode === 'mcq') q = genMCQ(sent, vocab, pool, sentences);
    else if (mode === 'short') q = genShort(sent, vocab, sentences);
    else if (mode === 'fill') q = genFill(sent, vocab, sentences);
    else if (mode === 'tf') q = genTF(sent, sentences);
    else if (mode === 'calc') q = genCalc(sent || '', diff);
    if (q && !out.some((p) => p.prompt === q!.prompt)) {
      q.id = `q_${Date.now()}_${out.length}_${Math.random().toString(36).slice(2, 5)}`;
      out.push(q);
    }
  }
  return out;
}

export function checkCorrect(q: Question, userAnswer: string): boolean {
  if (q.type === 'mcq' || q.type === 'tf') return userAnswer.trim().toLowerCase() === q.answer.trim().toLowerCase();
  if (q.type === 'calc') {
    const a = parseFloat(userAnswer.replace(/,/g, ''));
    const b = parseFloat(q.answer);
    if (isNaN(a) || isNaN(b)) return false;
    return Math.abs(a - b) < 0.01;
  }
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  return norm(userAnswer) === norm(q.answer);
}
