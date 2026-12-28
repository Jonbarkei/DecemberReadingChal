import { DEMO } from './db.js';
import { CHALLENGE } from './config.js';
import { ROSTER } from './data/roster.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const NAV = [
  ['index.html', 'Home', 'home'],
  ['books.html', 'Bookshelf', 'books'],
  ['log.html', 'Log a Book', 'log'],
  ['mybooks.html', 'My Books', 'mybooks'],
  ['leaderboard.html', 'Leaderboard', 'leaderboard'],
];

// ---------- entry code screen ----------
const GATE_KEY = 'rc-site-code';
function gatePassed() {
  if (!CHALLENGE.siteCode) return true;
  for (const store of [() => localStorage, () => sessionStorage]) {
    try { if (store().getItem(GATE_KEY) === CHALLENGE.siteCode) return true; } catch { /* storage blocked */ }
  }
  return window.__rcGateOk === true;
}
function rememberGate() {
  window.__rcGateOk = true;
  try { localStorage.setItem(GATE_KEY, CHALLENGE.siteCode); } catch {
    try { sessionStorage.setItem(GATE_KEY, CHALLENGE.siteCode); } catch { /* memory only */ }
  }
}

function mountGate() {
  if (gatePassed()) return;
  document.body.classList.add('gated');
  const gate = document.createElement('div');
  gate.className = 'gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'gate-title');
  const n = CHALLENGE.siteCode.length;
  gate.innerHTML = `
    <form class="gate-card" autocomplete="off" novalidate>
      <div class="gate-globe" aria-hidden="true">🌍</div>
      <div class="eyebrow">${esc(CHALLENGE.school)}</div>
      <h1 id="gate-title">${esc(CHALLENGE.title)}</h1>
      <p class="muted">Enter the ${n}-digit code from your teacher to get in.</p>
      <input class="gate-input" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="${n}"
        aria-label="${n}-digit code" placeholder="${'•'.repeat(n)}" autofocus>
      <p class="gate-msg" aria-live="polite"></p>
      <button class="btn primary lg block" type="submit">Enter</button>
    </form>`;
  document.body.append(gate);
  const form = $('form', gate);
  const input = $('.gate-input', gate);
  const msg = $('.gate-msg', gate);
  const tryCode = () => {
    if (input.value === CHALLENGE.siteCode) {
      rememberGate();
      gate.classList.add('gate-out');
      document.body.classList.remove('gated');
      setTimeout(() => gate.remove(), 250);
      return true;
    }
    return false;
  };
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, n);
    msg.textContent = '';
    if (input.value.length === n && !tryCode()) wrong();
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!tryCode()) wrong(); });
  function wrong() {
    msg.textContent = input.value ? 'That code isn\'t right. Try again.' : 'Type the code first.';
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
    input.value = '';
    input.focus();
  }
  setTimeout(() => input.focus(), 50);
}

export function mountChrome() {
  mountGate();
  document.documentElement.classList.add('rc-ready');
  const page = document.body.dataset.page;
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="wrap header-inner">
      <a class="brand" href="index.html" aria-label="Home">
        <span class="brand-globe" aria-hidden="true">🌍</span>
        <span class="brand-text"><strong>${esc(CHALLENGE.title)}</strong><small>${esc(CHALLENGE.school)} · ${esc(CHALLENGE.subtitle)}</small></span>
      </a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav id="site-nav" class="site-nav">
        ${NAV.map(([href, label, key]) => `<a href="${href}" class="${key === page ? 'active' : ''} ${key === 'log' ? 'nav-cta' : ''}">${label}</a>`).join('')}
      </nav>
    </div>`;
  document.body.prepend(header);
  const toggle = $('.nav-toggle', header);
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  if (DEMO) {
    const b = document.createElement('div');
    b.className = 'demo-banner';
    b.innerHTML = `<div class="wrap"><strong>Demo mode:</strong> Firebase isn't connected yet, so everything is saved only in this browser. Add your Firebase config in <code>js/config.js</code> to go live.</div>`;
    header.after(b);
  }

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `<div class="wrap footer-inner">
      <span>${esc(CHALLENGE.school)} · ${esc(CHALLENGE.title)} · Core books are free on <a href="https://www.gutenberg.org" target="_blank" rel="noopener">Project Gutenberg</a>.</span>
      <a href="teacher.html">Teacher page</a>
    </div>`;
  document.body.append(footer);
}

// ---------- current student (this browser tab only) ----------
const CUR = 'rc-current-student';
export function getCurrent() {
  try { return JSON.parse(sessionStorage.getItem(CUR)); } catch { return null; }
}
export function setCurrent(s) {
  try { s ? sessionStorage.setItem(CUR, JSON.stringify(s)) : sessionStorage.removeItem(CUR); } catch { /* ignore */ }
}

// ---------- toast ----------
export function toast(msg, kind = 'info') {
  let host = $('#toasts');
  if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.append(host); }
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  host.append(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}

// ---------- modal confirm ----------
export function confirmModal({ title, body, confirmText = 'OK', cancelText = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdl-t">
        <h3 id="mdl-t">${esc(title)}</h3>
        <div class="modal-body">${body}</div>
        <div class="modal-actions">
          <button class="btn ghost" data-r="0">${esc(cancelText)}</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(confirmText)}</button>
        </div></div>`;
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') done(false); };
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) done(false);
      const r = e.target.closest('[data-r]');
      if (r) done(r.dataset.r === '1');
    });
    document.addEventListener('keydown', onKey);
    document.body.append(wrap);
    $('[data-r="1"]', wrap).focus();
  });
}

// ---------- searchable name picker ----------
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '');

export function namePicker(el, { onSelect, initial } = {}) {
  el.classList.add('picker');
  el.innerHTML = `
    <input class="input picker-input" type="text" placeholder="Start typing your name…" autocomplete="off"
      role="combobox" aria-expanded="false" aria-autocomplete="list" aria-label="Your name">
    <ul class="picker-list" role="listbox" hidden></ul>`;
  const input = $('input', el);
  input.id = (el.id || 'name') + 'Input';
  const list = $('ul', el);
  let items = [];
  let active = -1;
  let selected = null;

  const render = () => {
    const q = fold(input.value.trim());
    items = q ? ROSTER.filter((s) => fold(s.name).split(/\s+/).some((w) => w.startsWith(q)) || fold(s.name).includes(q)).slice(0, 8) : [];
    active = items.length ? 0 : -1;
    list.innerHTML = items.length
      ? items.map((s, i) => `<li role="option" data-i="${i}" class="${i === active ? 'active' : ''}">${highlight(s.name, q)}${s.teacher ? ' <span class="pill">Teacher</span>' : ''}</li>`).join('')
      : (q ? `<li class="empty">No match. Check the spelling, or ask your teacher to add you.</li>` : '');
    const show = !!q && !(selected && selected.name === input.value);
    list.hidden = !show;
    input.setAttribute('aria-expanded', String(show));
  };
  const choose = (s) => {
    selected = s;
    input.value = s.name;
    list.hidden = true;
    el.classList.add('chosen');
    onSelect && onSelect(s);
  };
  input.addEventListener('input', () => {
    if (selected && input.value !== selected.name) { selected = null; el.classList.remove('chosen'); onSelect && onSelect(null); }
    render();
  });
  input.addEventListener('focus', () => { if (!selected) render(); else input.select(); });
  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { active = Math.min(items.length - 1, active + 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); e.preventDefault(); }
    else if (e.key === 'Enter') { if (items[active]) choose(items[active]); e.preventDefault(); return; }
    else if (e.key === 'Escape') { list.hidden = true; return; }
    else return;
    $$('li', list).forEach((li, i) => li.classList.toggle('active', i === active));
  });
  list.addEventListener('mousedown', (e) => {
    const li = e.target.closest('li[data-i]');
    if (li) { e.preventDefault(); choose(items[Number(li.dataset.i)]); }
  });
  document.addEventListener('click', (e) => { if (!el.contains(e.target)) list.hidden = true; });

  if (initial && ROSTER.some((s) => s.id === initial.id)) choose(ROSTER.find((s) => s.id === initial.id));
  return {
    get value() { return selected; },
    clear() { selected = null; input.value = ''; el.classList.remove('chosen'); render(); },
    focus() { input.focus(); },
  };
}

function highlight(name, q) {
  if (!q) return esc(name);
  const i = fold(name).indexOf(q);
  if (i < 0) return esc(name);
  return esc(name.slice(0, i)) + '<mark>' + esc(name.slice(i, i + q.length)) + '</mark>' + esc(name.slice(i + q.length));
}

// ---------- grade buttons ----------
export function gradePicker(el, { value = null, onChange } = {}) {
  el.classList.add('grade-picker');
  el.setAttribute('role', 'radiogroup');
  el.innerHTML = CHALLENGE.grades.map((g) => `<button type="button" role="radio" class="grade-btn" data-g="${g}" aria-checked="false">${g}<small>th</small></button>`).join('');
  let cur = null;
  const set = (g, fire = false) => {
    cur = g == null ? null : Number(g);
    $$('.grade-btn', el).forEach((b) => {
      const on = Number(b.dataset.g) === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
    if (fire && onChange) onChange(cur);
  };
  el.addEventListener('click', (e) => { const b = e.target.closest('.grade-btn'); if (b) set(b.dataset.g, true); });
  set(value);
  return { set: (g) => set(g), get value() { return cur; } };
}

// ---------- formatting ----------
export function fmtDuration(ms) {
  if (ms <= 0) return '0:00';
  const s = Math.ceil(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function fmtDate(ms, opts = { month: 'short', day: 'numeric' }) {
  return new Date(ms).toLocaleDateString(undefined, opts);
}

export function levelPill(level) {
  return `<span class="pill level-${String(level).toLowerCase()}">${esc(level)}</span>`;
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function medal(rank) {
  return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `<span class="rank-num">${rank}</span>`;
}

// ---------- celebration ----------
export function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const host = document.createElement('div');
  host.className = 'confetti';
  const colors = ['#d9573b', '#e0a526', '#2f6f6a', '#3b6fd9', '#8e5bd1'];
  for (let i = 0; i < 80; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 2 + Math.random() * 1.5 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    host.append(p);
  }
  document.body.append(host);
  setTimeout(() => host.remove(), 4200);
}

export function loadingHTML(text = 'Loading…') {
  return `<div class="loading"><span class="spinner" aria-hidden="true"></span>${esc(text)}</div>`;
}

export function errorHTML(err) {
  console.error(err);
  const perm = /permission|insufficient/i.test(String(err && (err.code || err.message)));
  return `<div class="notice error"><strong>Something went wrong.</strong> ${perm ? 'The database refused the request — check the Firestore rules (see README).' : 'Check your internet connection and refresh the page.'}</div>`;
}
