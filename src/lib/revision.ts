/** Revision section: class and subject keys shared by the admin forms and the student page. */

export const REVISION_CLASS_OPTIONS = [
  { key: 'CLASS_10', label: 'admin.revision.class10' },
  { key: 'CLASS_11', label: 'admin.revision.class11' },
  { key: 'CLASS_12', label: 'admin.revision.class12' },
  { key: 'DROPPER', label: 'admin.revision.dropper' },
];

export const REVISION_SUBJECT_OPTIONS = [
  { key: 'MATHS', label: 'admin.revision.subjects.maths' },
  { key: 'SCIENCE', label: 'admin.revision.subjects.science' },
  { key: 'PHYSICS', label: 'admin.revision.subjects.physics' },
  { key: 'CHEMISTRY', label: 'admin.revision.subjects.chemistry' },
  { key: 'BIOLOGY', label: 'admin.revision.subjects.biology' },
];

/** Classes a student can pick; `value` is what is saved in metadata.studentClass. */
export const STUDENT_CLASS_OPTIONS = [
  { value: 'Class 9', label: 'student.profile.class9' },
  { value: 'Class 10', label: 'admin.revision.class10' },
  { value: 'Class 11', label: 'admin.revision.class11' },
  { value: 'Class 12', label: 'admin.revision.class12' },
  { value: 'Dropper', label: 'student.profile.dropper' },
];

/**
 * Older profiles hold free text ("11th", "dropper"). Map it to one of the
 * STUDENT_CLASS_OPTIONS values so the picker shows the saved class. Same order
 * of checks as classKeyFor on the server: "12th pass" is a dropper.
 */
export function toStudentClass(value?: string | null): string {
  const s = String(value || '').toLowerCase();
  if (!s.trim()) return '';
  if (/drop|repeat|13|pass/.test(s)) return 'Dropper';
  if (/12|xii/.test(s)) return 'Class 12';
  if (/11|xi/.test(s)) return 'Class 11';
  if (/10|\bx(th)?\b/.test(s)) return 'Class 10';
  if (/9|\bix(th)?\b/.test(s)) return 'Class 9';
  return '';
}

/**
 * "Class 10 Maths Chapter 1: Real Numbers" -> the chapter name and the part
 * before the colon, so a card can show the chapter name on its own line.
 * A title without a colon comes back whole, with no series.
 */
export function splitTitle(title: string): { name: string; series: string } {
  const i = title.indexOf(':');
  if (i <= 0 || i >= title.length - 1) return { name: title, series: '' };
  return { name: title.slice(i + 1).trim(), series: title.slice(0, i).trim() };
}
