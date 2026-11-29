import {
  mountChrome, $, $$, esc, namePicker, getCurrent, setCurrent, toast, fmtDate,
  levelPill, confirmModal, loadingHTML, errorHTML, ordinal,
} from '../ui.js';
import * as db from '../db.js';
import { BOOK_BY_ID, readLink } from '../data/books.js';
import { CHALLENGE } from '../config.js';
import { computeStandings } from '../stats.js';

mountChrome();

const out = $('#mine');
let current = null;

namePicker($('#namePick'), {
  initial: getCurrent(),
  onSelect: (s) => {
    current = s;
    if (!s) { out.innerHTML = ''; return; }
    setCurrent(s);
    load();
  },
});

async function load() {
  const s = current;
  out.innerHTML = loadingHTML('Opening your passport…');
  try {
    const [logs, students] = await Promise.all([db.listLogs(), db.listStudents()]);
    if (current !== s) return;
    render(s, logs, students);
  } catch (e) {
    out.innerHTML = errorHTML(e);
  }
}

function render(s, logs, students) {
  const mine = logs.filter((l) => l.studentId === s.id).sort((a, b) => b.loggedAt - a.loggedAt);
  const studentDoc = students.find((x) => x.id === s.id);
  const grade = studentDoc?.grade ?? mine[0]?.grade ?? null;
  const { readers } = computeStandings(logs, students);
  const me = readers.find((r) => r.id === s.id);
  const gradeReaders = readers.filter((r) => r.grade === grade);
  const gradeRank = me ? gradeReaders.findIndex((r) => r.id === s.id) + 1 : null;
  const total = mine.reduce((a, l) => a + (l.points || 0), 0);
  const initials = s.name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('');

  out.innerHTML = `
    <div class="card" style="margin-top:20px">
      <div class="profile">
        <div class="avatar" aria-hidden="true">${esc(initials)}</div>
        <div style="flex:1 1 180px">
          <h2 style="margin:0">${esc(s.name)}</h2>
          ${s.teacher ? '<span class="pill">🍎 Teacher</span> ' : ''}<label class="muted small" for="gradeSel">${s.teacher ? 'Helping grade' : 'Grade'}</label>
          <select id="gradeSel" style="width:auto;padding:6px 10px;margin-left:6px">
            <option value="">Pick…</option>
            ${CHALLENGE.grades.map((g) => `<option value="${g}" ${Number(grade) === g ? 'selected' : ''}>${g}th</option>`).join('')}
          </select>
        </div>
        <div class="stat-row">
          <div class="stat"><b>${total}</b><span>points</span></div>
          <div class="stat"><b>${mine.length}</b><span>books</span></div>
          <div class="stat"><b>${me ? ordinal(me.rank) : '—'}</b><span>${gradeRank ? `overall · ${ordinal(gradeRank)} in grade` : 'overall'}</span></div>
        </div>
      </div>
    </div>
    <div class="section-head" style="margin-top:28px">
      <h2>Stamped books</h2>
      <a class="btn primary sm" href="log.html">+ Log a book</a>
    </div>
    ${mine.length ? mine.map(bookRow).join('') : `<div class="card empty-state"><div class="icon">🧳</div><p>No books yet. Finish one and <a href="log.html">log it</a> to earn your first stamp!</p></div>`}
  `;

  $('#gradeSel').addEventListener('change', async (e) => {
    const g = Number(e.target.value);
    if (!g) return;
    try {
      await db.saveStudent(s.id, s.name, g);
      toast(s.teacher ? `Now helping grade ${g}.` : `Moved to grade ${g}.`, 'good');
      load();
    } catch (err) { toast('Could not save grade.', 'bad'); console.error(err); }
  });

  $$('.mybook', out).forEach((row) => wireRow(row, mine.find((l) => l.id === row.dataset.id)));
}

function bookRow(l) {
  const b = BOOK_BY_ID[l.bookId] || { title: l.bookTitle, author: '', level: '' };
  const rating = Number(l.rating) || 0;
  const link = readLink(b);
  return `<div class="card mybook" data-id="${esc(l.id)}">
    <div>
      <div class="muted small">${l.shelf === 'bonus' ? 'Bonus shelf' : 'Core book'} · logged ${fmtDate(l.loggedAt, { month: 'short', day: 'numeric' })}</div>
      <h3 style="margin:2px 0">${esc(b.title)}</h3>
      <div class="muted">${esc(b.author)} ${b.level ? levelPill(b.level) : ''}</div>
    </div>
    <div class="pts">${l.points}<small>${l.multiplier > 1 ? `${l.basePoints} × ${l.multiplier}x` : 'pts'}</small></div>
    <div class="full">
      <div class="stars" role="radiogroup" aria-label="Your rating">
        ${[1, 2, 3, 4, 5].map((n) => `<button class="star ${n <= rating ? 'on' : ''}" data-n="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}
      </div>
    </div>
    <div class="full">
      <label class="field small" for="note-${esc(l.id)}">What did you think?</label>
      <textarea id="note-${esc(l.id)}" class="note-input" maxlength="1000" rows="2" placeholder="Favorite moment, who you'd recommend it to…">${esc(l.note || '')}</textarea>
      <div class="btn-row" style="margin-top:8px">
        <button class="btn teal sm save-note">Save note</button>
        ${link ? `<a class="btn ghost sm" href="${link}" target="_blank" rel="noopener">Open book ↗</a>` : ''}
        <button class="btn ghost sm remove" style="margin-left:auto;color:var(--bad)">Remove book</button>
      </div>
    </div>
  </div>`;
}

function wireRow(row, l) {
  $$('.star', row).forEach((st) => st.addEventListener('click', async () => {
    const n = Number(st.dataset.n);
    const val = Number(l.rating) === n ? 0 : n;
    try {
      await db.updateLog(l.id, { rating: val });
      l.rating = val;
      $$('.star', row).forEach((x) => x.classList.toggle('on', Number(x.dataset.n) <= val));
      toast(val ? `Rated ${val} star${val > 1 ? 's' : ''}.` : 'Rating cleared.', 'good');
    } catch (e) { toast('Could not save rating.', 'bad'); console.error(e); }
  }));
  $('.save-note', row).addEventListener('click', async () => {
    const note = $('.note-input', row).value.trim().slice(0, 1000);
    try { await db.updateLog(l.id, { note }); l.note = note; toast('Note saved.', 'good'); }
    catch (e) { toast('Could not save note.', 'bad'); console.error(e); }
  });
  $('.remove', row).addEventListener('click', async () => {
    const ok = await confirmModal({
      title: 'Remove this book?',
      body: `<p><strong>${esc(l.bookTitle)}</strong> and its <strong>${l.points} points</strong> will come off your total. You'd need to pass the quiz again to get it back, and the speed bonus may be lower by then.</p>`,
      confirmText: 'Remove book',
      danger: true,
    });
    if (!ok) return;
    try { await db.deleteLog(l.id); toast('Book removed.'); load(); }
    catch (e) { toast('Could not remove book.', 'bad'); console.error(e); }
  });
}
