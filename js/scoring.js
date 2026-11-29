import { CHALLENGE } from './config.js';
import { DEMO } from './db.js';

const DAY = 86400000;

function localDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function unlockAll() {
  if (CHALLENGE.unlockAllForTesting) return true;
  if (DEMO && typeof location !== 'undefined') {
    return new URLSearchParams(location.search).get('unlock') === '1';
  }
  return false;
}

export function unlockDate(book) {
  return localDate(book.drop || CHALLENGE.bonusUnlock);
}

export function hasEarlyAccess(book, studentId) {
  return !!(studentId && CHALLENGE.earlyAccess?.[studentId]?.includes(book.id));
}

export function isUnlocked(book, now = Date.now(), studentId = null) {
  return unlockAll() || hasEarlyAccess(book, studentId) || now >= unlockDate(book).getTime();
}

export function challengeOpen(now = Date.now()) {
  return now <= new Date(CHALLENGE.end).getTime();
}

// Returns { mult, label, endsAt|null }
export function multiplierFor(book, now = Date.now()) {
  if (book.shelf !== 'core') return { mult: 1, label: '1x', endsAt: null };
  const start = unlockDate(book).getTime();
  const elapsed = Math.max(0, now - start); // before the drop (testing only) counts as day 0
  for (const t of CHALLENGE.speedTiers) {
    if (elapsed < t.withinDays * DAY) {
      return { mult: t.mult, label: `${t.mult}x`, endsAt: start + t.withinDays * DAY };
    }
  }
  return { mult: 1, label: '1x', endsAt: null };
}

export function pointsFor(book, mult) {
  return Math.round(book.points * mult);
}

export function nextDrop(books, now = Date.now()) {
  const upcoming = books
    .filter((b) => b.shelf === 'core' && unlockDate(b).getTime() > now)
    .sort((a, b) => unlockDate(a) - unlockDate(b));
  if (!upcoming.length) return null;
  const t = unlockDate(upcoming[0]).getTime();
  return { at: t, books: upcoming.filter((b) => unlockDate(b).getTime() === t) };
}
