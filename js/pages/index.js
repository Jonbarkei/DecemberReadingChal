import { mountChrome, $, esc, fmtDuration, fmtDate, medal, loadingHTML } from '../ui.js';
import * as db from '../db.js';
import { CORE_BOOKS } from '../data/books.js';
import { CHALLENGE } from '../config.js';
import { nextDrop, isUnlocked, multiplierFor, unlockDate } from '../scoring.js';
import { computeStandings, gradeLabel } from '../stats.js';

mountChrome();

// ---------- next drop / live now ----------
function renderDrop() {
  const el = $('#nextDrop');
  const now = Date.now();
  const nd = nextDrop(CORE_BOOKS, now);
  const live = CORE_BOOKS.filter((b) => isUnlocked(b, now) && multiplierFor(b, now).mult > 1);
  let html = '<div class="stamp">NEW<br>DROP</div>';
  if (nd) {
    html += `<h3>Next drop · ${fmtDate(nd.at, { weekday: 'short', month: 'short', day: 'numeric' })}</h3>
      <div class="countdown">${fmtDuration(nd.at - now)}</div>
      <ul>${nd.books.map((b) => `<li><strong>${esc(b.title)}</strong><span>${esc(b.author)} · ${esc(b.level)} · ${b.points} pts</span></li>`).join('')}</ul>`;
  } else {
    html += `<h3>All books have dropped</h3><div class="countdown">Keep reading!</div>`;
  }
  if (live.length) {
    html += `<h3 style="margin-top:18px">Bonus multiplier live now</h3><ul>${live.map((b) => {
      const m = multiplierFor(b, now);
      return `<li><strong>${esc(b.title)} · ${m.label}</strong><span>${m.label} ends in ${fmtDuration(m.endsAt - now)}</span></li>`;
    }).join('')}</ul>`;
  }
  el.innerHTML = html;
}
renderDrop();
setInterval(renderDrop, 30000);

// ---------- multiplier table ----------
const tiers = CHALLENGE.speedTiers;
$('#multTable').innerHTML = tiers.map((t, i) => {
  const from = i === 0 ? 'Days 1–' + t.withinDays : `Days ${tiers[i - 1].withinDays + 1}–${t.withinDays}`;
  return `<tr><td>${from} after the drop</td><td>${t.mult}x</td></tr>`;
}).join('') + `<tr><td>Day ${tiers[tiers.length - 1].withinDays + 1} and later</td><td>1x</td></tr>`;

// ---------- mini class board ----------
const mini = $('#miniBoard');
mini.innerHTML = loadingHTML();
Promise.all([db.listLogs(), db.listStudents()])
  .then(([logs, students]) => {
    const { classes, readers } = computeStandings(logs, students);
    const max = Math.max(1, ...classes.map((c) => c.avg));
    const totalBooks = logs.length;
    mini.innerHTML = `
      <div class="stat-row" style="margin-bottom:16px">
        <div class="stat"><b>${totalBooks}</b><span>books read</span></div>
        <div class="stat"><b>${readers.length}</b><span>readers</span></div>
        <div class="stat"><b>${logs.reduce((a, l) => a + (l.points || 0), 0)}</b><span>points</span></div>
      </div>
      <div class="class-list">${classes.slice(0, 3).map((c) => `
        <div class="class-row ${c.rank === 1 && c.avg > 0 ? 'top' : ''}">
          <div class="medal">${c.avg > 0 ? medal(c.rank) : `<span class="rank-num">${c.rank}</span>`}</div>
          <div><div class="gname">${gradeLabel(c.grade, true)}</div><div class="bar"><i style="width:${(c.avg / max) * 100}%"></i></div></div>
          <div class="avg"><b>${c.avg.toFixed(1)}</b><span>avg pts</span></div>
        </div>`).join('')}</div>
      ${totalBooks ? '' : '<p class="muted center" style="margin-top:12px">No books logged yet. Be the first!</p>'}`;
  })
  .catch((e) => { mini.innerHTML = `<p class="muted">Standings will appear once the challenge starts.</p>`; console.error(e); });

// show the first drop date in the eyebrow when before the start
const first = unlockDate(CORE_BOOKS[0]);
if (Date.now() < first.getTime()) {
  document.querySelector('.eyebrow').textContent = `${CHALLENGE.school} · Grades 7–12 · Starts ${fmtDate(first.getTime(), { month: 'long', day: 'numeric' })}`;
}
