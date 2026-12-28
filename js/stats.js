import { CHALLENGE } from './config.js';
import { ROSTER_BY_ID } from './data/roster.js';

export const isTeacherId = (id) => !!ROSTER_BY_ID[id]?.teacher;
export function gradeLabel(g, long = false) {
  if (g == null || g === '') return '—';
  return long ? `Grade ${g}` : `${g}th`;
}

// Builds individual and class (grade) standings.
// Class rank = (points earned by the grade's students + points from teachers helping that grade)
//              ÷ number of students in the grade.
// A student counts once they've picked the grade, whether or not they've earned a book yet.
// Teachers pick a grade to help: their points add to it, but they don't count as students.
export function computeStandings(logs, students) {
  const gradeOf = {};
  for (const s of students) if (s.grade != null) gradeOf[s.id] = Number(s.grade);

  const readers = {};
  for (const l of logs) {
    const id = l.studentId;
    if (!readers[id]) {
      readers[id] = {
        id,
        name: ROSTER_BY_ID[id]?.name || l.studentName || id,
        grade: gradeOf[id] ?? (l.grade != null ? Number(l.grade) : null),
        teacher: isTeacherId(id),
        points: 0, books: 0, last: 0,
      };
    }
    const r = readers[id];
    r.points += Number(l.points) || 0;
    r.books += 1;
    r.last = Math.max(r.last, l.loggedAt || 0);
  }

  const classes = CHALLENGE.grades.map((g) => {
    const ids = new Set(Object.entries(gradeOf).filter(([, gr]) => gr === g).map(([id]) => id));
    Object.values(readers).forEach((r) => { if (r.grade === g) ids.add(r.id); });
    const studentIds = [...ids].filter((id) => !isTeacherId(id));
    const teacherIds = [...ids].filter((id) => isTeacherId(id));
    const all = [...ids].map((id) => readers[id]).filter(Boolean);
    const total = all.reduce((a, r) => a + r.points, 0);
    const books = all.reduce((a, r) => a + r.books, 0);
    const teacherPoints = teacherIds.reduce((a, id) => a + (readers[id]?.points || 0), 0);
    return {
      grade: g,
      members: studentIds.length,
      teachers: teacherIds.length,
      teacherPoints,
      total,
      books,
      // (a grade with teacher points but no students yet divides by 1, so those points still show)
      avg: total / Math.max(1, studentIds.length),
    };
  });

  const readerList = Object.values(readers).sort((a, b) => b.points - a.points || b.books - a.books || a.last - b.last);
  rank(readerList, (r) => r.points);
  classes.sort((a, b) => b.avg - a.avg || b.total - a.total || a.grade - b.grade);
  rank(classes, (c) => c.avg);
  return { readers: readerList, classes };
}

function rank(list, key) {
  let prev = null, r = 0;
  list.forEach((x, i) => {
    const v = key(x);
    if (v !== prev) { r = i + 1; prev = v; }
    x.rank = r;
  });
}
