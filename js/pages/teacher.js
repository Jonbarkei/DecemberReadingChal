import { mountChrome, $, $$, esc, fmtDate, toast, confirmModal, loadingHTML, errorHTML } from '../ui.js';
import * as db from '../db.js';
import { CHALLENGE } from '../config.js';
import { computeStandings, gradeLabel } from '../stats.js';
import { QUIZZES } from '../grader.js';

mountChrome();

const FLAG = 'rc-teacher-ok';
const okSession = () => { try { return sessionStorage.getItem(FLAG) === '1'; } catch { return false; } };

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

$('#gateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const h = await sha256($('#pass').value);
  if (h === CHALLENGE.teacherPasscodeSha256) {
    try { sessionStorage.setItem(FLAG, '1'); } catch { /* ignore */ }
    open();
  } else {
    toast('Wrong passcode.', 'bad');
  }
});

if (okSession()) open();

let logs = [];
let students = [];
let filter = '';
let onlyOpen = false;

async function open() {
  $('#gate').classList.add('hidden');
  const panel = $('#panel');
  panel.classList.remove('hidden');
  panel.innerHTML = loadingHTML();
  try {
    [logs, students] = await Promise.all([db.listLogs(), db.listStudents()]);
  } catch (e) { panel.innerHTML = errorHTML(e); return; }
  panel.innerHTML = `
    <div class="section-head">
      <div><span class="eyebrow">Teacher page</span><h1 style="margin:0">Challenge overview</h1></div>
      <div class="btn-row">
        <button class="btn ghost sm" id="csvStand">⬇ Standings CSV</button>
        <button class="btn ghost sm" id="csvLogs">⬇ All logs CSV</button>
        <button class="btn ghost sm" id="refresh">↻ Refresh</button>
      </div>
    </div>
    <div id="summary"></div>
    <div class="section">
      <h2>Logged books</h2>
      <div class="toolbar">
        <input class="input" id="tFilter" type="search" placeholder="Filter by student or book…">
        <label class="check"><input type="checkbox" id="tOpen"> Only entries with open answers</label>
      </div>
      <div id="logTable"></div>
    </div>`;
  $('#tFilter').addEventListener('input', (e) => { filter = e.target.value.trim().toLowerCase(); renderTable(); });
  $('#tOpen').addEventListener('change', (e) => { onlyOpen = e.target.checked; renderTable(); });
  $('#refresh').addEventListener('click', open);
  $('#csvStand').addEventListener('click', exportStandings);
  $('#csvLogs').addEventListener('click', exportLogs);
  renderSummary();
  renderTable();
}

function renderSummary() {
  const { classes, readers } = computeStandings(logs, students);
  $('#summary').innerHTML = `<div class="grid-3">
    <div class="card"><div class="stat-row" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat"><b>${logs.length}</b><span>books</span></div>
      <div class="stat"><b>${readers.length}</b><span>readers</span></div>
      <div class="stat"><b>${students.length}</b><span>registered</span></div>
    </div></div>
    ${classes.slice(0, 2).map((c) => `<div class="card"><strong>#${c.rank} · ${gradeLabel(c.grade, true)}</strong><div class="muted">${c.avg.toFixed(1)} avg · ${c.total} pts · ${c.members} student${c.members === 1 ? "" : "s"}${c.teachers ? ` + ${c.teachers} teacher${c.teachers === 1 ? "" : "s"}` : ""}</div></div>`).join('')}
  </div>`;
}

function keyFor(bookId, q) {
  const item = (QUIZZES[bookId] || []).find((x) => x.q === q);
  return item ? item.a : '';
}

function renderTable() {
  const rows = logs
    .filter((l) => !filter || (l.studentName + ' ' + l.bookTitle).toLowerCase().includes(filter))
    .filter((l) => !onlyOpen || (l.quiz || []).some((x) => x.open))
    .sort((a, b) => b.loggedAt - a.loggedAt);
  if (!rows.length) { $('#logTable').innerHTML = '<div class="card empty-state"><p>No entries.</p></div>'; return; }
  $('#logTable').innerHTML = `<div class="table-wrap"><table class="board">
    <thead><tr><th>When</th><th>Student</th><th>Book</th><th class="num">Pts</th><th>Quiz answers</th><th></th></tr></thead>
    <tbody>${rows.map((l) => `<tr data-id="${esc(l.id)}">
      <td class="small">${fmtDate(l.loggedAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
      <td><strong>${esc(l.studentName)}</strong><div class="muted small">${esc(gradeLabel(Number(l.grade), true))}</div></td>
      <td>${esc(l.bookTitle)}</td>
      <td class="num pts">${l.points}<div class="muted small">${l.multiplier > 1 ? l.basePoints + '×' + l.multiplier : ''}</div></td>
      <td><details class="log-detail"><summary>${l.score}/${(l.quiz || []).length} correct${(l.quiz || []).some((x) => x.open) ? ' <span class="tag open">open</span>' : ''}</summary>
        <ul class="qa">${(l.quiz || []).map((x) => `<li>
          <div class="q">${esc(x.q.replace(/^open:\s*/i, ''))}<span class="tag ${x.ok ? 'ok' : 'bad'}">${x.ok ? 'accepted' : 'wrong'}</span>${x.open ? '<span class="tag open">open</span>' : ''}</div>
          <div>“${esc(x.answer)}”</div>
          <div class="k small">Key: ${esc(keyFor(l.bookId, x.q))}</div>
        </li>`).join('')}</ul>
        ${l.note ? `<p class="small" style="margin:8px 0 0"><strong>Student note:</strong> ${esc(l.note)}</p>` : ''}
      </details></td>
      <td><button class="btn ghost sm del" style="color:var(--bad)">Remove</button></td>
    </tr>`).join('')}</tbody></table></div>`;
  $$('.del', $('#logTable')).forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.closest('tr').dataset.id;
    const l = logs.find((x) => x.id === id);
    const ok = await confirmModal({
      title: 'Remove this entry?',
      body: `<p>This takes <strong>${l.points} points</strong> away from ${esc(l.studentName)} for <em>${esc(l.bookTitle)}</em>. They can log the book again by passing a new quiz. This can't be undone.</p>`,
      confirmText: 'Remove', danger: true,
    });
    if (!ok) return;
    try { await db.deleteLog(id); logs = logs.filter((x) => x.id !== id); renderSummary(); renderTable(); toast('Entry removed.'); }
    catch (e) { toast('Could not remove.', 'bad'); console.error(e); }
  }));
}

function csv(rows) {
  return rows.map((r) => r.map((v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\n');
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportStandings() {
  const { classes, readers } = computeStandings(logs, students);
  const rows = [['Section', 'Rank', 'Name / Grade', 'Grade', 'Books', 'Points', 'Avg points']];
  classes.forEach((c) => rows.push(['Class', c.rank, gradeLabel(c.grade, true), gradeLabel(c.grade), c.books, c.total, c.avg.toFixed(2)]));
  readers.forEach((r) => rows.push(['Reader', r.rank, r.name, gradeLabel(r.grade), r.books, r.points, '']));
  download('reading-challenge-standings.csv', csv(rows));
}
function exportLogs() {
  const rows = [['Logged', 'Student', 'Grade', 'Book', 'Shelf', 'Base', 'Multiplier', 'Points', 'Score', 'Rating', 'Note']];
  logs.forEach((l) => rows.push([new Date(l.loggedAt).toISOString(), l.studentName, gradeLabel(Number(l.grade)), l.bookTitle, l.shelf, l.basePoints, l.multiplier, l.points, l.score, l.rating || '', l.note || '']));
  download('reading-challenge-logs.csv', csv(rows));
}
