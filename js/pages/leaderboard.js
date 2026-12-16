import { mountChrome, $, $$, esc, medal, getCurrent, loadingHTML, errorHTML } from '../ui.js';
import * as db from '../db.js';
import { CHALLENGE } from '../config.js';
import { computeStandings, gradeLabel } from '../stats.js';

mountChrome();

const me = getCurrent();
let logs = null;
let students = [];
let gradeFilter = 'all';
let search = '';

$('#classesPane').innerHTML = loadingHTML();
$('#readersTable').innerHTML = loadingHTML();

$('#boardTabs').addEventListener('click', (e) => {
  const t = e.target.closest('.tab');
  if (!t) return;
  $$('.tab', $('#boardTabs')).forEach((x) => x.classList.toggle('on', x === t));
  $('#classesPane').classList.toggle('hidden', t.dataset.tab !== 'classes');
  $('#readersPane').classList.toggle('hidden', t.dataset.tab !== 'readers');
});

$('#gradeChips').innerHTML = ['all', ...CHALLENGE.grades]
  .map((g) => `<button class="chip ${g === 'all' ? 'on' : ''}" data-g="${g}">${g === 'all' ? 'All grades' : g + 'th'}</button>`).join('');
$('#gradeChips').addEventListener('click', (e) => {
  const c = e.target.closest('.chip');
  if (!c) return;
  gradeFilter = c.dataset.g;
  $$('.chip', $('#gradeChips')).forEach((x) => x.classList.toggle('on', x === c));
  render();
});
$('#readerSearch').addEventListener('input', (e) => { search = e.target.value.trim().toLowerCase(); render(); });

function render() {
  if (!logs) return;
  const { classes, readers } = computeStandings(logs, students);
  const max = Math.max(1, ...classes.map((c) => c.avg));

  $('#classesPane').innerHTML = `<div class="class-list">${classes.map((c) => `
    <div class="class-row ${c.rank === 1 && c.avg > 0 ? 'top' : ''}">
      <div class="medal">${c.avg > 0 ? medal(c.rank) : `<span class="rank-num">${c.rank}</span>`}</div>
      <div>
        <div class="gname">${gradeLabel(c.grade, true)}</div>
        <div class="class-sub">${c.members} student${c.members === 1 ? '' : 's'} · ${c.books} book${c.books === 1 ? '' : 's'} · ${c.total} total pts${c.teachers ? ` · 🍎 ${c.teachers} teacher${c.teachers === 1 ? '' : 's'} helping (+${c.teacherPoints})` : ''}</div>
        <div class="bar"><i style="width:${(c.avg / max) * 100}%"></i></div>
      </div>
      <div class="avg"><b>${c.avg.toFixed(1)}</b><span>avg pts / student</span></div>
    </div>`).join('')}</div>
    <p class="muted small" style="margin-top:12px">A student counts toward a grade once they've picked that grade when logging a book. Teachers pick a grade to help: their points add to that grade's total without counting as an extra student.</p>`;

  const list = readers.filter((r) =>
    (gradeFilter === 'all' || String(r.grade) === gradeFilter) &&
    (!search || r.name.toLowerCase().includes(search)));
  // Rank within the filtered grade when a grade is selected.
  let prev = null, rk = 0;
  list.forEach((r, i) => { if (r.points !== prev) { rk = i + 1; prev = r.points; } r.shown = gradeFilter === 'all' ? r.rank : rk; });

  $('#readersTable').innerHTML = list.length ? `<div class="table-wrap"><table class="board">
    <thead><tr><th>Rank</th><th>Reader</th><th class="hide-sm">Grade</th><th class="num">Books</th><th class="num">Points</th></tr></thead>
    <tbody>${list.map((r) => `<tr class="${me && me.id === r.id ? 'me' : ''}">
      <td class="rank">${medal(r.shown)}</td>
      <td><strong>${esc(r.name)}</strong>${me && me.id === r.id ? ' <span class="pill done">You</span>' : ''}${r.teacher ? ' <span class="pill">🍎 Teacher</span>' : ''}</td>
      <td class="hide-sm">${gradeLabel(r.grade)}</td>
      <td class="num">${r.books}</td>
      <td class="num pts">${r.points}</td>
    </tr>`).join('')}</tbody></table></div>`
    : `<div class="card empty-state"><div class="icon">📖</div><p>${readers.length ? 'Nobody matches that filter yet.' : 'No books logged yet — the first reader takes the top spot!'}</p></div>`;
}

Promise.resolve()
  .then(() => db.listStudents())
  .then((s) => {
    students = s;
    db.watchLogs((l) => { logs = l; render(); }, (e) => { $('#classesPane').innerHTML = errorHTML(e); });
  })
  .catch((e) => { $('#classesPane').innerHTML = errorHTML(e); $('#readersTable').innerHTML = ''; });

// students' grades change rarely; refresh them every 2 minutes
setInterval(() => db.listStudents().then((s) => { students = s; render(); }).catch(() => {}), 120000);
