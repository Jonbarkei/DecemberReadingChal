import { mountChrome, $, $$, esc, fmtDuration, fmtDate, levelPill } from '../ui.js';
import { CORE_BOOKS, BONUS_BOOKS, readLink } from '../data/books.js';
import { isUnlocked, unlockDate, multiplierFor } from '../scoring.js';

mountChrome();

$('#coreCount').textContent = CORE_BOOKS.length;
$('#bonusCount').textContent = BONUS_BOOKS.length;

function bookCard(b, now) {
  const unlocked = isUnlocked(b, now);
  const link = readLink(b);
  const m = multiplierFor(b, now);
  const meta = b.shelf === 'core'
    ? `${levelPill(b.level)}<span class="pill">${esc(b.region)}</span><span class="pill">${esc(b.words)} words</span>`
    : `${levelPill(b.level)}<span class="pill">${b.pages} pages</span><span class="pill">${esc(b.copy)}</span>`;
  return `<article class="book ${b.shelf} ${unlocked ? '' : 'locked'}">
    <div class="meta">${meta}<span class="pts">${b.points}<small> pts</small></span></div>
    <div class="title">${esc(b.title)}</div>
    <div class="by">${esc(b.author)}${b.gutenberg ? ` · Gutenberg #${b.gutenberg}` : ''}</div>
    ${b.note ? `<div class="note">⚠️ ${esc(b.note)}</div>` : ''}
    <div class="actions">
      ${unlocked
        ? `${m.mult > 1 ? `<span class="pill mult" title="Ends in ${fmtDuration(m.endsAt - now)}">${m.label} now</span>` : ''}
           ${link ? `<a class="btn ghost sm" href="${link}" target="_blank" rel="noopener">Read free ↗</a>` : ''}
           <a class="btn primary sm" href="log.html?book=${b.id}">I finished it</a>`
        : `<span class="lock-msg">🔒 Unlocks in ${fmtDuration(unlockDate(b).getTime() - now)}</span>
           ${link ? `<a class="btn ghost sm" href="${link}" target="_blank" rel="noopener">Preview ↗</a>` : ''}`}
    </div>
  </article>`;
}

function renderCore() {
  const now = Date.now();
  const groups = {};
  CORE_BOOKS.forEach((b) => { (groups[b.drop] = groups[b.drop] || []).push(b); });
  $('#coreShelf').innerHTML = Object.entries(groups).map(([drop, books]) => {
    const t = unlockDate(books[0]).getTime();
    const open = isUnlocked(books[0], now);
    return `<div class="drop-group">
      <div class="drop-label"><span class="date">${fmtDate(t, { month: 'short', day: 'numeric' })}</span>
        <span class="pill ${open ? 'done' : ''}">${open ? 'Open' : 'Coming soon'}</span></div>
      <div class="book-grid">${books.map((b) => bookCard(b, now)).join('')}</div>
    </div>`;
  }).join('');
}

function renderBonus() {
  const now = Date.now();
  const q = $('#bonusSearch').value.trim().toLowerCase();
  const lvl = $('#bonusLevel').value;
  const free = $('#bonusFree').checked;
  const list = BONUS_BOOKS.filter((b) =>
    (!q || (b.title + ' ' + b.author).toLowerCase().includes(q)) &&
    (!lvl || b.level === lvl) &&
    (!free || b.copy.includes('Gutenberg')));
  $('#bonusGrid').innerHTML = list.length
    ? list.map((b) => bookCard(b, now)).join('')
    : '<p class="muted">No books match.</p>';
}

$('#shelfTabs').addEventListener('click', (e) => {
  const t = e.target.closest('.tab');
  if (!t) return;
  $$('.tab', $('#shelfTabs')).forEach((x) => x.classList.toggle('on', x === t));
  $('#coreShelf').classList.toggle('hidden', t.dataset.tab !== 'core');
  $('#bonusShelf').classList.toggle('hidden', t.dataset.tab !== 'bonus');
});
['input', 'change'].forEach((ev) => {
  $('#bonusSearch').addEventListener(ev, renderBonus);
  $('#bonusLevel').addEventListener(ev, renderBonus);
  $('#bonusFree').addEventListener(ev, renderBonus);
});

renderCore();
renderBonus();
setInterval(() => { renderCore(); }, 60000);
