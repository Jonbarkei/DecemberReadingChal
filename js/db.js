// Data layer. Uses Cloud Firestore when js/config.js has a real Firebase config,
// otherwise a browser-only demo store (localStorage) so the site can be tried locally.
import { firebaseConfig } from './config.js';

export const DEMO = !firebaseConfig || !firebaseConfig.apiKey || /^YOUR_/i.test(firebaseConfig.apiKey);

const SDK = '10.12.2';
let firePromise = null;
function fire() {
  if (!firePromise) {
    firePromise = (async () => {
      const [appMod, f] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`),
      ]);
      const app = appMod.initializeApp(firebaseConfig);
      return { f, db: f.getFirestore(app) };
    })();
  }
  return firePromise;
}

const toMs = (v) => {
  if (v == null) return null;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  return Number(v) || null;
};

export const logId = (studentId, bookId) => `${studentId}__${bookId}`;

// ---------- demo store ----------
const KEY = 'readingChallengeDemoV1';
let mem = null;
const demoListeners = new Set();
function store() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(KEY)); } catch { mem = null; }
  if (!mem || typeof mem !== 'object') mem = {};
  for (const k of ['students', 'logs', 'attempts']) mem[k] = mem[k] || {};
  return mem;
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* storage blocked: keep in memory */ }
  demoListeners.forEach((fn) => fn());
}
if (DEMO && typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { mem = null; demoListeners.forEach((fn) => fn()); }
  });
}
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- students ----------
export async function getStudent(id) {
  if (DEMO) return store().students[id] ? clone(store().students[id]) : null;
  const { f, db } = await fire();
  const s = await f.getDoc(f.doc(db, 'students', id));
  return s.exists() ? s.data() : null;
}

export async function saveStudent(id, name, grade) {
  const data = { name, grade: Number(grade) };
  if (DEMO) { store().students[id] = { ...data, updatedAt: Date.now() }; persist(); return; }
  const { f, db } = await fire();
  await f.setDoc(f.doc(db, 'students', id), { ...data, updatedAt: f.serverTimestamp() });
}

export async function listStudents() {
  if (DEMO) return Object.entries(store().students).map(([id, d]) => ({ id, ...clone(d) }));
  const { f, db } = await fire();
  const snap = await f.getDocs(f.collection(db, 'students'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---------- logs (one per student per book) ----------
const normLog = (id, d) => ({ ...d, id, loggedAt: toMs(d.loggedAt) ?? Date.now() });

export async function listLogs() {
  if (DEMO) return Object.entries(store().logs).map(([id, d]) => normLog(id, clone(d)));
  const { f, db } = await fire();
  const snap = await f.getDocs(f.collection(db, 'logs'));
  return snap.docs.map((d) => normLog(d.id, d.data()));
}

export async function logsFor(studentId) {
  if (DEMO) return (await listLogs()).filter((l) => l.studentId === studentId);
  const { f, db } = await fire();
  const snap = await f.getDocs(f.query(f.collection(db, 'logs'), f.where('studentId', '==', studentId)));
  return snap.docs.map((d) => normLog(d.id, d.data()));
}

export function watchLogs(cb, onError) {
  if (DEMO) {
    const run = () => listLogs().then(cb);
    run();
    demoListeners.add(run);
    return () => demoListeners.delete(run);
  }
  let unsub = () => {};
  let cancelled = false;
  fire().then(({ f, db }) => {
    if (cancelled) return;
    unsub = f.onSnapshot(
      f.collection(db, 'logs'),
      (snap) => cb(snap.docs.map((d) => normLog(d.id, d.data()))),
      (err) => onError && onError(err),
    );
  }).catch((e) => onError && onError(e));
  return () => { cancelled = true; unsub(); };
}

export async function createLog(data) {
  const id = logId(data.studentId, data.bookId);
  if (DEMO) {
    const m = store();
    if (m.logs[id]) throw new Error('already-logged');
    m.logs[id] = { ...data, loggedAt: Date.now() };
    persist();
    return id;
  }
  const { f, db } = await fire();
  const ref = f.doc(db, 'logs', id);
  await f.runTransaction(db, async (tx) => {
    const s = await tx.get(ref);
    if (s.exists()) throw new Error('already-logged');
    tx.set(ref, { ...data, loggedAt: f.serverTimestamp() });
  });
  return id;
}

export async function updateLog(id, patch) {
  if (DEMO) {
    const m = store();
    if (!m.logs[id]) throw new Error('not-found');
    m.logs[id] = { ...m.logs[id], ...patch };
    persist();
    return;
  }
  const { f, db } = await fire();
  await f.updateDoc(f.doc(db, 'logs', id), patch);
}

export async function deleteLog(id) {
  if (DEMO) { delete store().logs[id]; persist(); return; }
  const { f, db } = await fire();
  await f.deleteDoc(f.doc(db, 'logs', id));
}

// ---------- quiz attempts (cooldown + which questions were last served) ----------
export async function attemptsFor(studentId) {
  if (DEMO) {
    return Object.values(store().attempts).filter((a) => a.studentId === studentId).map(clone);
  }
  const { f, db } = await fire();
  const snap = await f.getDocs(f.query(f.collection(db, 'attempts'), f.where('studentId', '==', studentId)));
  return snap.docs.map((d) => d.data());
}

export async function setAttempt(data) {
  const id = logId(data.studentId, data.bookId);
  const clean = {
    studentId: data.studentId,
    bookId: data.bookId,
    lockedUntil: Math.round(data.lockedUntil),
    lastQs: data.lastQs || [],
    fails: data.fails || 0,
  };
  if (DEMO) { store().attempts[id] = clean; persist(); return; }
  const { f, db } = await fire();
  await f.setDoc(f.doc(db, 'attempts', id), clean);
}
