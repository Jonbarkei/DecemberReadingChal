import {
  mountChrome, $, $$, esc, namePicker, gradePicker, getCurrent, setCurrent, toast,
  fmtDuration, fmtDate, confetti, levelPill, confirmModal, loadingHTML, errorHTML,
} from '../ui.js';
import * as db from '../db.js';
import { ALL_BOOKS, BOOK_BY_ID, readLink } from '../data/books.js';
import { isUnlocked, unlockDate, multiplierFor, pointsFor, challengeOpen } from '../scoring.js';
import { pickQuestions, grade, displayQuestion } from '../grader.js';
import { CHALLENGE } from '../config.js';
import { gradeLabel } from '../stats.js';

mountChrome();

const RETRY_MS = CHALLENGE.retryMinutes * 60000;
const state = {
  student: null, savedGrade: null, grade: null,
  logs: new Map(), attempts: new Map(),
  tab: 'core', search: '',
  book: null, mult: null, qs: [], idx: 0, results: [], usedRetry: false,
};
const wantBook = new URLSearchParams(location.search).get('book');
if (wantBook && BOOK_BY_ID[wantBook]) state.tab = BOOK_BY_ID[wantBook].shelf;

// ---------- steps ----------
const STEPS = ['who', 'book', 'quiz', 'done'];
function show(step) {
  STEPS.forEach((s) => $(`#s-${s}`).classList.toggle('hidden', s !== step));
  const i = STEPS.indexOf(step);
  $$('#stepper li').forEach((li, j) => {
    li.classList.toggle('on', j === i);
    li.classList.toggle('done', j < i);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- step 1: who ----------
const nextBtn = $('#toBook');
const updateNext = () => { nextBtn.disabled = !(state.student && state.grade != null); };
const teacherNote = document.createElement('p');
teacherNote.className = 'notice';
teacherNote.innerHTML = '🍎 <strong>Teachers:</strong> pick the grade you want to help. Your points add to that grade\'s total.';
teacherNote.hidden = true;
$('#gradePick').before(teacherNote);
const whoLine = () => `Logging as <strong>${esc(state.student.name)}</strong> · ${state.student.teacher ? 'Helping ' : ''}${gradeLabel(state.grade, true)} · ${state.logs.size} book${state.logs.size === 1 ? '' : 's'} so far`;
const gp = gradePicker($('#gradePick'), { onChange: (g) => { state.grade = g; updateNext(); } });
namePicker($('#namePick'), {
  initial: getCurrent(),
  onSelect: async (s) => {
    state.student = s;
    state.savedGrade = null;
    teacherNote.hidden = !s?.teacher;
    if (!s) { updateNext(); return; }
    setCurrent(s);
    try {
      const doc = await db.getStudent(s.id);
      if (state.student !== s) return;
      state.savedGrade = doc?.grade ?? null;
      if (state.savedGrade != null) { state.grade = state.savedGrade; gp.set(state.grade); }
    } catch (e) { console.error(e); }
    updateNext();
  },
});

nextBtn.addEventListener('click', async () => {
  if (!challengeOpen()) {
    toast('The challenge has ended — logging is closed.', 'bad');
    return;
  }
  nextBtn.disabled = true;
  nextBtn.textContent = 'Loading your books…';
  try {
    if (state.grade !== state.savedGrade) {
      await db.saveStudent(state.student.id, state.student.name, state.grade);
      state.savedGrade = state.grade;
    }
    const [logs, attempts] = await Promise.all([db.logsFor(state.student.id), db.attemptsFor(state.student.id)]);
    state.logs = new Map(logs.map((l) => [l.bookId, l]));
    state.attempts = new Map(attempts.map((a) => [a.bookId, a]));
    $('#whoLine').innerHTML = whoLine();
    renderBooks();
    show('book');
    if (wantBook && BOOK_BY_ID[wantBook]) {
      const st = statusOf(BOOK_BY_ID[wantBook]);
      if (st.k === 'open') openBook(BOOK_BY_ID[wantBook]);
    }
  } catch (e) {
    $('#s-who').insertAdjacentHTML('beforeend', errorHTML(e));
  } finally {
    nextBtn.textContent = 'Next: choose your book →';
    updateNext();
  }
});
$('#backWho').addEventListener('click', () => show('who'));

// ---------- step 2: book ----------
function statusOf(b) {
  if (state.logs.has(b.id)) return { k: 'done', log: state.logs.get(b.id) };
  if (!isUnlocked(b, Date.now(), state.student?.id)) return { k: 'locked', at: unlockDate(b).getTime() };
  const a = state.attempts.get(b.id);
  if (a && a.lockedUntil > Date.now()) return { k: 'cool', until: a.lockedUntil };
  return { k: 'open' };
}

function renderBooks() {
  const now = Date.now();
  const q = state.search.toLowerCase();
  const list = ALL_BOOKS.filter((b) => b.shelf === state.tab && (!q || (b.title + ' ' + b.author).toLowerCase().includes(q)));
  $('#bookGrid').innerHTML = list.map((b) => {
    const st = statusOf(b);
    const m = multiplierFor(b, now);
    let status = '';
    if (st.k === 'done') status = `<div class="status ok">✓ Earned ${st.log.points} pts</div>`;
    else if (st.k === 'locked') status = `<div class="status">🔒 Unlocks ${fmtDate(st.at, { weekday: 'short', month: 'short', day: 'numeric' })}</div>`;
    else if (st.k === 'cool') status = `<div class="status cool">⏳ Try again in <span data-until="${st.until}">${fmtDuration(st.until - now)}</span></div>`;
    else if (m.mult > 1) status = `<div class="status"><span class="pill mult">${m.label}</span> for ${fmtDuration(m.endsAt - now)} more → ${pointsFor(b, m.mult)} pts</div>`;
    return `<button class="book ${b.shelf} ${st.k === 'locked' ? 'locked' : ''}" data-id="${b.id}" ${st.k === 'open' ? '' : 'disabled'}>
      <div class="meta">${levelPill(b.level)}${b.shelf === 'bonus' ? `<span class="pill">${esc(b.copy)}</span>` : ''}<span class="pts">${b.points}<small> pts</small></span></div>
      <div class="title">${esc(b.title)}</div>
      <div class="by">${esc(b.author)}</div>
      ${status}
    </button>`;
  }).join('') || '<p class="muted">No books match.</p>';
}

$('#bookGrid').addEventListener('click', (e) => {
  const card = e.target.closest('button.book');
  if (card && !card.disabled) openBook(BOOK_BY_ID[card.dataset.id]);
});
$('#logTabs').addEventListener('click', (e) => {
  const t = e.target.closest('.tab');
  if (!t) return;
  state.tab = t.dataset.tab;
  $$('.tab', $('#logTabs')).forEach((x) => x.classList.toggle('on', x === t));
  renderBooks();
});
$('#bookSearch').addEventListener('input', (e) => { state.search = e.target.value.trim(); renderBooks(); });
$$('.tab', $('#logTabs')).forEach((x) => x.classList.toggle('on', x.dataset.tab === state.tab));

setInterval(() => {
  const now = Date.now();
  let expired = false;
  $$('[data-until]').forEach((el) => {
    const left = Number(el.dataset.until) - now;
    if (left <= 0) expired = true;
    el.textContent = fmtDuration(left);
  });
  if (expired && !$('#s-book').classList.contains('hidden')) renderBooks();
}, 1000);

async function openBook(b) {
  const m = multiplierFor(b);
  const pts = pointsFor(b, m.mult);
  const link = readLink(b);
  const ok = await confirmModal({
    title: 'Ready for your quiz?',
    confirmText: 'Start quiz',
    cancelText: 'Not yet',
    body: `<div class="confirm-book">
        <div class="title">${esc(b.title)}</div>
        <div class="muted">${esc(b.author)}</div>
        <div><strong>${pts} points</strong> ${m.mult > 1 ? `(${b.points} × ${m.label} speed bonus)` : ''}</div>
      </div>
      <ul class="rules">
        <li>You'll get <strong>${CHALLENGE.questionsPerQuiz} random questions</strong> about the book.</li>
        <li>Get <strong>${CHALLENGE.passScore} right</strong> to earn the points.</li>
        <li>Each answer is checked as soon as you submit it.</li>
        <li>If you don't pass (or leave early), you can try again in <strong>${CHALLENGE.retryMinutes} minutes</strong> with new questions.</li>
      </ul>
      ${link ? `<p class="small muted" style="margin:10px 0 0">Haven't finished? <a href="${link}" target="_blank" rel="noopener">Read it free</a>.</p>` : ''}`,
  });
  if (ok) startQuiz(b, m);
}

// ---------- step 3: quiz ----------
async function startQuiz(b, m) {
  const prev = state.attempts.get(b.id);
  const qs = pickQuestions(b.id, prev?.lastQs || [], CHALLENGE.questionsPerQuiz);
  const att = {
    studentId: state.student.id, bookId: b.id,
    lockedUntil: Date.now() + RETRY_MS, lastQs: qs.map((q) => q.i), fails: prev?.fails || 0,
  };
  $('#quizCard').innerHTML = loadingHTML('Getting your questions…');
  show('quiz');
  try {
    // Starting a quiz uses up your try, so reloading the page can't skip the wait.
    await db.setAttempt(att);
    state.attempts.set(b.id, att);
  } catch (e) {
    $('#quizCard').innerHTML = errorHTML(e) + '<button class="btn ghost" id="qBack" style="margin-top:12px">← Back to books</button>';
    $('#qBack').onclick = () => show('book');
    return;
  }
  Object.assign(state, { book: b, mult: m, qs, idx: 0, results: [], usedRetry: false });
  renderQuestion();
}

function dots() {
  return `<div class="qdots" aria-hidden="true">${state.qs.map((_, i) => {
    const r = state.results[i];
    return `<span class="qdot ${r ? (r.ok ? 'ok' : 'bad') : i === state.idx ? 'cur' : ''}"></span>`;
  }).join('')}</div>`;
}

function renderQuestion() {
  const q = state.qs[state.idx];
  state.usedRetry = false;
  $('#quizCard').innerHTML = `
    <div class="quiz-top">
      <span class="muted"><strong>${esc(state.book.title)}</strong> · Question ${state.idx + 1} of ${state.qs.length}</span>
      ${dots()}
    </div>
    <div class="question">${esc(displayQuestion(q.q))}</div>
    ${q.open ? '<p class="field-hint">💬 Open answer: share a specific detail from the book — a name, place, or event.</p>' : ''}
    <textarea id="ans" maxlength="500" rows="3" placeholder="Type your answer…" aria-label="Your answer"></textarea>
    <div id="fb"></div>
    <div class="btn-row" style="margin-top:16px;justify-content:flex-end">
      <span class="muted small" style="margin-right:auto">Spelling doesn't have to be perfect.</span>
      <button class="btn primary" id="check">Check answer</button>
    </div>`;
  const ans = $('#ans');
  ans.focus();
  ans.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#check').click(); } });
  $('#check').addEventListener('click', checkAnswer);
}

const PRAISE = ['Correct!', 'Nailed it!', 'Yes — that matches!', 'Spot on!', 'Great reading!'];

function checkAnswer() {
  const q = state.qs[state.idx];
  const ans = $('#ans');
  const text = ans.value.trim();
  const r = grade(state.book.id, q, text);
  const fb = $('#fb');
  if (r.empty) { toast('Type an answer first.'); ans.focus(); return; }
  if (!r.ok && r.retry && !state.usedRetry) {
    state.usedRetry = true;
    fb.innerHTML = `<div class="feedback hint"><span class="big">✏️</span><span>${esc(r.msg)} You can edit your answer once.</span></div>`;
    ans.focus();
    return;
  }
  state.results[state.idx] = { q: q.q, i: q.i, answer: text, ok: !!r.ok, open: !!q.open };
  ans.readOnly = true;
  fb.innerHTML = r.ok
    ? `<div class="feedback ok"><span class="big">✅</span><span>${PRAISE[state.idx % PRAISE.length]}${q.open ? ' (Your teacher may review open answers.)' : ''}</span></div>`
    : `<div class="feedback bad"><span class="big">❌</span><span>Not quite — that doesn't match the answer key.</span></div>`;
  $('.qdots').outerHTML = dots();
  const last = state.idx === state.qs.length - 1;
  const btn = $('#check');
  btn.textContent = last ? 'See my results →' : 'Next question →';
  btn.replaceWith(btn.cloneNode(true));
  const nb = $('#check');
  nb.addEventListener('click', () => { if (last) finish(); else { state.idx++; renderQuestion(); } });
  nb.focus();
}

// ---------- step 4: results ----------
async function finish() {
  const b = state.book;
  const correct = state.results.filter((r) => r.ok).length;
  const passed = correct >= CHALLENGE.passScore;
  const card = $('#resultCard');
  card.innerHTML = loadingHTML('Saving…');
  show('done');
  const att = state.attempts.get(b.id);

  if (!passed) {
    att.fails = (att.fails || 0) + 1;
    att.lockedUntil = Date.now() + RETRY_MS;
    try { await db.setAttempt(att); } catch (e) { console.error(e); }
    card.innerHTML = `
      <div class="emoji">📚</div>
      <h2>Not this time</h2>
      <p class="lead" style="margin:0 auto 10px">You got <strong>${correct} of ${state.qs.length}</strong> — you need ${CHALLENGE.passScore} to earn this book.</p>
      <p class="muted">Take another look at the book. You can try again with new questions in</p>
      <div class="timer" id="retryTimer">${fmtDuration(RETRY_MS)}</div>
      <div class="btn-row" style="justify-content:center;margin-top:20px">
        <button class="btn primary" id="another">Pick a different book</button>
        ${readLink(b) ? `<a class="btn ghost" href="${readLink(b)}" target="_blank" rel="noopener">Open the book ↗</a>` : ''}
      </div>`;
    const t = setInterval(() => {
      const left = att.lockedUntil - Date.now();
      const el = $('#retryTimer');
      if (!el) return clearInterval(t);
      el.textContent = left > 0 ? fmtDuration(left) : 'Ready now!';
      if (left <= 0) clearInterval(t);
    }, 1000);
    $('#another').onclick = () => { renderBooks(); show('book'); };
    return;
  }

  const points = pointsFor(b, state.mult.mult);
  const log = {
    studentId: state.student.id,
    studentName: state.student.name,
    grade: Number(state.grade),
    bookId: b.id,
    bookTitle: b.title,
    shelf: b.shelf,
    basePoints: b.points,
    multiplier: state.mult.mult,
    points,
    score: correct,
    quiz: state.results.map((r) => ({ q: r.q, answer: r.answer.slice(0, 500), ok: r.ok, open: r.open })),
  };
  try {
    await db.createLog(log);
    state.logs.set(b.id, { ...log, loggedAt: Date.now() });
  } catch (e) {
    if (String(e.message).includes('already-logged')) {
      card.innerHTML = `<div class="emoji">✅</div><h2>Already counted</h2><p>You've already earned points for <strong>${esc(b.title)}</strong>. Each book counts once.</p>
        <button class="btn primary" id="another">Log another book</button>`;
      $('#another').onclick = () => { renderBooks(); show('book'); };
      return;
    }
    card.innerHTML = errorHTML(e) + `<p class="muted">You passed! Ask your teacher to add <strong>${esc(b.title)}</strong> for you if this keeps happening.</p>`;
    return;
  }
  const total = [...state.logs.values()].reduce((a, l) => a + (l.points || 0), 0);
  card.innerHTML = `
    <div class="emoji">🎉</div>
    <h2>You passed — ${correct} of ${state.qs.length}!</h2>
    <div class="big-pts">+${points}</div>
    <div class="breakdown">
      <span>${b.points} base pts</span>
      ${state.mult.mult > 1 ? `<span>×</span><span class="pill mult">${state.mult.label} speed bonus</span>` : ''}
      <span>=</span><span>${points} pts</span>
    </div>
    <p class="lead" style="margin:0 auto 20px"><strong>${esc(b.title)}</strong> is stamped in your passport. You now have <strong>${total} points</strong> from ${state.logs.size} book${state.logs.size === 1 ? '' : 's'}.</p>
    <div class="btn-row" style="justify-content:center">
      <button class="btn primary" id="another">Log another book</button>
      <a class="btn ghost" href="leaderboard.html">See the leaderboard</a>
      <a class="btn ghost" href="mybooks.html">My books</a>
    </div>`;
  $('#another').onclick = () => {
    $('#whoLine').innerHTML = whoLine();
    renderBooks();
    show('book');
  };
  confetti();
}

// Warn before leaving in the middle of a quiz (leaving still starts the retry wait).
window.addEventListener('beforeunload', (e) => {
  if (!$('#s-quiz').classList.contains('hidden') && state.results.length < state.qs.length) {
    e.preventDefault();
    e.returnValue = '';
  }
});

show('who');
