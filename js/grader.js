// Instant answer grading. Compares a student's answer with the answer key using
// keyword matching that tolerates typos, plurals, number words and partial answers.
// Open questions accept any specific detail that clearly comes from the book.
import { QUIZ_TEXT } from './data/quizzes.js';
import { BOOK_BY_ID } from './data/books.js';

// ---------- quiz bank ----------
function parseQuiz(text) {
  const out = {};
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('@')) { cur = line.slice(1).trim(); out[cur] = []; continue; }
    const i = line.indexOf(' | ');
    if (!cur || i < 0) continue;
    const q = line.slice(0, i).trim();
    const a = line.slice(i + 3).trim();
    out[cur].push({ q, a, i: out[cur].length, open: isOpenItem(q, a) });
  }
  return out;
}

function isOpenItem(q, a) {
  if (/^any\s+(two|three|2|3)\s+of\b/i.test(a)) return false;
  return /^open:/i.test(q) || /^open:/i.test(a) || /^any\b/i.test(a);
}

export const QUIZZES = parseQuiz(QUIZ_TEXT);

export function displayQuestion(q) {
  return q.replace(/^open:\s*/i, '');
}

// ---------- question picking ----------
function rand(n) {
  if (globalThis.crypto && crypto.getRandomValues) {
    const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n;
  }
  return Math.floor(Math.random() * n);
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Picks n random questions, skipping the ones this student saw last time,
// and favoring questions with a definite answer (at most one open question when possible).
export function pickQuestions(bookId, exclude = [], n = 3) {
  const all = QUIZZES[bookId] || [];
  let pool = all.filter((x) => !exclude.includes(x.i));
  if (pool.length < n) pool = all;
  const closed = shuffle(pool.filter((x) => !x.open));
  const open = shuffle(pool.filter((x) => x.open));
  const picked = closed.slice(0, Math.min(n - 1, closed.length));
  const rest = shuffle([...closed.slice(picked.length), ...open]);
  while (picked.length < n && rest.length) picked.push(rest.shift());
  return shuffle(picked);
}

// ---------- text normalization ----------
const STOP = new Set(`a an the and or of to in on at by for from with as is was were be been being it its
his her hers their theirs them they he she him we us you your our i me my this that these those which what
who whom whose when where why how did do does done has have had about around into onto than then there here
also very just only some all each so but if not no would could should will can may might must up out off
down again more such own same too s t etc`.split(/\s+/));

const NUMBERS = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8',
  nine: '9', ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
  sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19', twenty: '20', thirty: '30',
  forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90', hundred: '100',
  first: '1st', second: '2nd', third: '3rd', fourth: '4th', fifth: '5th', sixth: '6th',
  seventh: '7th', eighth: '8th', ninth: '9th', tenth: '10th', thirteenth: '13th', eighteenth: '18th',
  twentieth: '20th', '21st': '21st',
};
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const MONTHS = {
  jan: 'january', feb: 'february', apr: 'april', jun: 'june', jul: 'july', aug: 'august',
  sep: 'september', sept: 'september', oct: 'october', nov: 'november', dec: 'december',
};

const IRREGULAR = {
  sold: 'sell', sank: 'sink', sunk: 'sink', ran: 'run', fled: 'flee', flew: 'fly', threw: 'throw', thrown: 'throw',
  took: 'take', taken: 'take', won: 'win', ate: 'eat', eaten: 'eat', froze: 'freeze', frozen: 'freeze',
  fought: 'fight', built: 'build', bought: 'buy', caught: 'catch', wrote: 'write', written: 'write', led: 'lead',
  left: 'leave', kept: 'keep', found: 'find', met: 'meet', gave: 'give', given: 'give', swam: 'swim', stole: 'steal',
  stolen: 'steal', hid: 'hide', hidden: 'hide', rode: 'ride', fell: 'fall', fallen: 'fall', broke: 'break',
  broken: 'break', became: 'become', began: 'begin', begun: 'begin', drove: 'drive', sent: 'send', taught: 'teach',
  thought: 'think', brought: 'bring', felt: 'feel', held: 'hold', lost: 'lose', saw: 'see', seen: 'see', went: 'go',
  gone: 'go', knew: 'know', known: 'know', grew: 'grow', grown: 'grow', chose: 'choose', chosen: 'choose',
  died: 'die', dying: 'die', men: 'man', women: 'woman', children: 'child', mice: 'mouse', feet: 'foot',
};

const skeleton = (w) => w[0] + w.slice(1).replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');

function stem(w) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (/\d/.test(w)) return w;
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && /(ches|shes|xes|sses)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

export function tokenize(raw) {
  let s = String(raw || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/(\d),(\d{3})/g, '$1$2');
  s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_, t, o) => String(TENS[t.toLowerCase()] + ONES[o.toLowerCase()]));
  const words = s.match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?/g) || [];
  const out = [];
  words.forEach((w, idx) => {
    let t = w.toLowerCase().replace(/'s$/, '').replace(/'/g, '');
    if (NUMBERS[t]) t = NUMBERS[t];
    if (MONTHS[t]) t = MONTHS[t];
    const num = /\d/.test(t);
    if (STOP.has(t)) return;
    if (!num && t.length < 2) return;
    out.push({ t, s: stem(t), num, cap: /^[A-Z]/.test(w), first: idx === 0 });
  });
  return out;
}

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

const numVal = (t) => t.replace(/(st|nd|rd|th)$/, '');

function tokMatch(k, s) {
  if (k.num || s.num) return k.num && s.num && numVal(k.t) === numVal(s.t);
  if (k.t === s.t || k.s === s.s) return true;
  const a = k.t, b = s.t;
  const [sh, lo] = a.length <= b.length ? [a, b] : [b, a];
  if (sh.length >= 4 && lo.startsWith(sh) && lo.length - sh.length <= 3) return true; // sail / sailor
  if (a.length >= 4 && b.includes(a)) return true; // "hand" inside "handbag"
  const L = Math.max(a.length, b.length);
  // Four-letter words: allow a missing letter (Fog/Fogg) but not a swapped one (Iran/Iraq).
  if (L >= 5 || (L === 4 && a[0] === b[0] && a.length !== b.length)) {
    const d = lev(a, b);
    if (d <= 1) return true;
    if (L >= 8 && d <= 2) return true;
  }
  // Sound-alike spelling ("modesteen" for "Modestine"): same first letter and consonants.
  if (L >= 6 && a[0] === b[0]) {
    const ka = skeleton(a), kb = skeleton(b);
    if (ka.length >= 4 && ka === kb) return true;
  }
  return false;
}

const weight = (t) => (t.num ? 2 : t.cap && !t.first ? 2 : 1);

// ---------- alternatives inside an answer key ----------
const SPLIT_WORDS = /\s+(?:from|by|at|in|on|with|after|aboard|over|during|via|while|because|using)\s+/i;

function properRuns(text) {
  const words = text.replace(/\([^)]*\)/g, ' ').split(/\s+/).filter(Boolean);
  const runs = [];
  let cur = [];
  const flush = (atStart) => {
    if (cur.length && (!atStart || cur.length >= 2)) runs.push(cur.join(' '));
    cur = [];
  };
  let runStart = 0;
  words.forEach((w, i) => {
    const clean = w.replace(/[^A-Za-z'’.-]/g, '');
    const isCap = /^[A-Z]/.test(clean) && !STOP.has(clean.toLowerCase());
    const isJoin = /^(of|de|du|da|del|van|von|the)$/i.test(clean) && cur.length;
    if (isCap || isJoin) {
      if (!cur.length) runStart = i;
      cur.push(clean);
    } else flush(runStart === 0);
  });
  flush(runStart === 0);
  return runs;
}

function alternatives(key) {
  const base = key.replace(/^open:\s*/i, '').trim();
  const alts = new Set([base]);
  const noParen = base.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  alts.add(noParen);
  (base.match(/\(([^)]*)\)/g) || []).forEach((p) => alts.add(p.slice(1, -1).replace(/^(or|others?:)\s*/i, '')));
  for (const x of [...alts]) {
    x.split(/\s*(?:;|\/|\bor\b|:)\s*/i).forEach((p) => alts.add(p));
  }
  for (const x of [...alts]) {
    x.split(SPLIT_WORDS).forEach((p) => alts.add(p));
  }
  properRuns(base).forEach((r) => alts.add(r));
  return [...alts].map((s) => s.trim()).filter((s) => s && tokenize(s).length);
}

function altScore(keyToks, st, qStems) {
  let toks = keyToks.filter((t) => !qStems.has(t.s));
  if (!toks.length) toks = keyToks;
  if (!toks.length) return { ok: false, ratio: 0 };
  const kn = toks.filter((t) => t.num);
  const sn = st.filter((t) => t.num);
  if (kn.length && sn.length) {
    // The student gave a number: the key's main (largest) number must be among them.
    const main = kn.reduce((m, k) => (Number(numVal(k.t)) > Number(numVal(m.t)) ? k : m), kn[0]);
    if (!sn.some((s) => tokMatch(main, s))) return { ok: false, ratio: 0 };
  }
  if (kn.length && toks.length === kn.length && !sn.length) return { ok: false, ratio: 0 };
  let tot = 0, got = 0;
  toks.forEach((k, i) => {
    const w = weight(k);
    tot += w;
    const joinNext = toks[i + 1] ? k.t + toks[i + 1].t : null; // "hand bag" vs "handbag"
    const joinPrev = toks[i - 1] ? toks[i - 1].t + k.t : null;
    if (st.some((s) => tokMatch(k, s) || s.t === joinNext || s.t === joinPrev)) got += w;
  });
  const ratio = got / tot;
  const need = toks.length <= 2 ? 0.5 : 0.33;
  return { ok: got > 0 && ratio >= need, ratio };
}

const loose = (x) => ' ' + String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

function closedGrade(question, key, student) {
  const alts = alternatives(key);
  if (!alts.length) {
    // Key is only small words (e.g. "Why", "If"): look for it as a whole word.
    const k = loose(key.replace(/^(the|a|an)\s+/i, '')).trim();
    return !!k && loose(student).includes(' ' + k + ' ');
  }
  const qStems = new Set(tokenize(question).map((t) => t.s));
  // If every word of the key is also in the question ("Battle of Britain"), accept only a short
  // answer that contains all of the key's words, so pasting the question back doesn't pass.
  const keyToks = tokenize(key);
  if (keyToks.length && keyToks.every((t) => qStems.has(t.s))) {
    const all = tokenize(student);
    return all.length <= keyToks.length + 2 && keyToks.every((k) => all.some((s) => tokMatch(k, s)));
  }
  // Words copied from the question don't count toward the answer.
  const st = tokenize(student).filter((t) => t.num || !qStems.has(t.s));
  if (!st.length) return false;
  // A number that appears nowhere in the key (wrong year, wrong count) makes the answer wrong.
  const keyNums = tokenize(key).filter((t) => t.num);
  const stuNums = st.filter((t) => t.num);
  if (keyNums.length && stuNums.some((s) => !keyNums.some((k) => tokMatch(k, s)))) return false;
  const anyN = key.match(/^any\s+(two|three|2|3)\s+of:?\s*/i);
  if (anyN) {
    const need = { two: 2, three: 3, 2: 2, 3: 3 }[anyN[1].toLowerCase()];
    const items = key.slice(anyN[0].length).split(/,|\band\b/i).map((s) => s.trim()).filter(Boolean);
    const hits = items.filter((it) => altScore(tokenize(it), st, qStems).ok).length;
    return hits >= need;
  }
  return alts.some((alt) => altScore(tokenize(alt), st, qStems).ok);
}

// ---------- book vocabulary for open questions ----------
const GENERIC = new Set(['open', 'any', 'accurate', 'specific', 'correct', 'detail', 'answer', 'reasonable',
  'book', 'text', 'describe', 'name', 'thing', 'idea', 'say', 'tied', 'tie', 'example', 'think', 'most',
  'person', 'people', 'place', 'time', 'life', 'like', 'give', 'real', 'based', 'chapter', 'author',
  'thoughtful', 'answers', 'vary', 'come', 'must', 'show', 'mean', 'make', 'made', 'good', 'great',
  'one', 'other', 'many', 'much', 'well', 'still', 'way', 'part', 'want', 'feel', 'agree', 'disagree',
  'summary', 'summarize', 'question', 'surprising', 'learned', 'interesting', 'reading', 'readings'].map(stem));

const vocabCache = {};
function vocabFor(bookId) {
  if (vocabCache[bookId]) return vocabCache[bookId];
  const b = BOOK_BY_ID[bookId] || {};
  const text = [b.title, b.author, b.region, ...(QUIZZES[bookId] || []).flatMap((x) => [x.q, x.a])].join(' ');
  const set = new Set();
  for (const t of tokenize(text)) {
    if (t.num || t.t.length < 4 || GENERIC.has(t.s)) continue;
    set.add(t.s);
  }
  return (vocabCache[bookId] = set);
}

function examplesOf(key) {
  const parts = [];
  (key.match(/\(([^)]*)\)/g) || []).forEach((p) => parts.push(p.slice(1, -1)));
  const colon = key.match(/^any[^:]*:\s*(.+)$/i);
  if (colon) parts.push(colon[1]);
  const such = key.match(/such as (.+)$/i);
  if (such) parts.push(such[1]);
  return parts
    .flatMap((p) => p.split(/,|;|\bor\b|\band\b/i))
    .map((s) => s.replace(/\betc\.?/i, '').trim())
    .filter((s) => tokenize(s).length);
}

// ---------- public grading ----------
// Returns { ok, open, retry?, msg? }. retry=true means "too vague, let them try once more".
export function grade(bookId, item, answer) {
  const text = String(answer || '').trim();
  if (!text || (text.length < 2 && !/\d/.test(text)) || !/[a-z0-9]/i.test(text)) {
    return { ok: false, open: item.open, retry: true, empty: true, msg: 'Type an answer first.' };
  }
  if (!item.open) return { ok: closedGrade(item.q, item.a, text), open: false };

  const key = item.a.replace(/^open:\s*/i, '').trim();
  const qClean = displayQuestion(item.q);
  // 1) The key gives a concrete answer ("Open: Donald Knuth") or a full sentence: try matching it.
  if (!/^any\b/i.test(key) && closedGrade(qClean, key, text)) return { ok: true, open: true };
  const st = tokenize(text);
  const qStems = new Set(tokenize(qClean).map((t) => t.s));
  // 2) The key lists example details: matching any one of them counts.
  if (examplesOf(key).some((ex) => altScore(tokenize(ex), st, qStems).ok)) return { ok: true, open: true };
  // 3) Otherwise: a real, specific answer that is clearly about this book.
  const content = st.filter((t) => !qStems.has(t.s));
  if (content.length < 3) {
    return { ok: false, open: true, retry: true, msg: 'Add a little more — give a specific detail from the book (a name, place, or event).' };
  }
  const vocab = vocabFor(bookId);
  const specific = content.some((t) => vocab.has(t.s) || t.num || (t.cap && !t.first));
  if ((specific && content.length >= 3) || content.length >= 12) return { ok: true, open: true };
  return { ok: false, open: true, retry: true, msg: 'Be more specific — mention a real name, place, or event from the book.' };
}
