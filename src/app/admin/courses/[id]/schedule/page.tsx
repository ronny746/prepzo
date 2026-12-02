"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowLeft, ArrowUp, CalendarPlus, Loader2, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { adminAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';
import { TestSchedulePlanner } from '@/components/course/TestSchedulePlanner';
import { TEST_SCHEDULE_TEMPLATES, type TestSchedule, type TestScheduleKind, type TestScheduleRow } from '@/lib/test-schedule-templates';

const KINDS: TestScheduleKind[] = ['MINOR', 'MAJOR', 'FULL', 'SUBJECT'];
const EMPTY: TestSchedule = { title: '', subtitle: '', subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'], rows: [] };

/** Dates come back from the API as ISO timestamps; the editor works in YYYY-MM-DD (IST). */
const toInputDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
};

const fromCourse = (s: Partial<TestSchedule> | null | undefined): TestSchedule => (s && Array.isArray(s.rows)
  ? {
      title: s.title || '',
      subtitle: s.subtitle || '',
      subjects: s.subjects?.length ? [...s.subjects] : [...EMPTY.subjects],
      rows: s.rows.map((r) => ({ date: toInputDate(r.date), testType: r.testType, kind: (r.kind || 'MINOR') as TestScheduleKind, syllabus: [...(r.syllabus || [])] })),
    }
  : { ...EMPTY, subjects: [...EMPTY.subjects] });

const errorMessage = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message || t('admin.testSchedule.saveFailed');

export default function CourseTestSchedulePage() {
  const params = useParams<{ id: string }>();
  const courseId = params?.id;
  const router = useRouter();
  const [courseName, setCourseName] = useState('');
  const [schedule, setSchedule] = useState<TestSchedule>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!courseId) return;
    adminAPI.getCourseById(courseId)
      .then((res: { data?: { data?: { name?: string; testSchedule?: TestSchedule } } }) => {
        const course = res.data?.data;
        setCourseName(course?.name || '');
        setSchedule(fromCourse(course?.testSchedule));
      })
      .catch(() => toast.error(t('admin.testSchedule.loadFailed')))
      .finally(() => setLoading(false));
  }, [courseId]);

  const setRow = (i: number, patch: Partial<TestScheduleRow>) =>
    setSchedule((s) => ({ ...s, rows: s.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const setCell = (i: number, col: number, value: string) =>
    setSchedule((s) => ({ ...s, rows: s.rows.map((r, j) => {
      if (j !== i) return r;
      const syllabus = Array.from({ length: s.subjects.length }, (_, k) => r.syllabus[k] || '');
      syllabus[col] = value;
      return { ...r, syllabus };
    }) }));
  const move = (i: number, dir: -1 | 1) => setSchedule((s) => {
    const rows = [...s.rows];
    const j = i + dir;
    if (j < 0 || j >= rows.length) return s;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    return { ...s, rows };
  });
  const addRow = () => setSchedule((s) => ({
    ...s,
    rows: [...s.rows, { date: '', testType: t('admin.testSchedule.newTestName', { n: s.rows.length + 1 }), kind: 'MINOR', syllabus: s.subjects.map(() => '') }],
  }));
  const loadTemplate = (id: string) => {
    const tpl = TEST_SCHEDULE_TEMPLATES.find((x) => x.id === id);
    if (!tpl) return;
    if (schedule.rows.length && !window.confirm(t('admin.testSchedule.replaceConfirm'))) return;
    setSchedule(JSON.parse(JSON.stringify(tpl.schedule)));
  };

  const save = async (clear = false) => {
    if (!courseId) return;
    if (clear && !window.confirm(t('admin.testSchedule.removeConfirm'))) return;
    const bad = schedule.rows.findIndex((r) => !r.date || !r.testType.trim());
    if (!clear && bad >= 0) {
      toast.error(t('admin.testSchedule.rowInvalid', { n: bad + 1 }));
      return;
    }
    setSaving(true);
    try {
      const payload = clear ? null : {
        title: schedule.title,
        subtitle: schedule.subtitle,
        subjects: schedule.subjects.map((s) => s.trim()).filter(Boolean),
        rows: schedule.rows.map((r) => ({ date: r.date, testType: r.testType.trim(), kind: r.kind, syllabus: r.syllabus.map((c) => c.trim()) })),
      };
      const res = await adminAPI.updateCourse(courseId, { testSchedule: payload });
      setSchedule(fromCourse(res.data?.data?.testSchedule));
      toast.success(clear ? t('admin.testSchedule.removed') : t('admin.testSchedule.saved'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-16"><Loader2 className="animate-spin text-[#025036]" aria-label={t('admin.testSchedule.loading')} /></div>;
  }

  const input = 'w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-[#025036] focus:outline-none focus:ring-2 focus:ring-[#025036]/20';

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => router.push(`/admin/courses/${courseId}`)} className="flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft size={16} aria-hidden /> {t('admin.testSchedule.back')}
        </button>
        <div className="flex flex-wrap gap-2">
          <select aria-label={t('admin.testSchedule.loadTemplate')} defaultValue="" onChange={(e) => { loadTemplate(e.target.value); e.target.value = ''; }}
            className="rounded-xl border border-[#E5A00D]/50 bg-[#FFF8E6] px-3 py-2.5 text-xs font-bold text-[#7a5200]">
            <option value="" disabled>{t('admin.testSchedule.loadTemplate')}</option>
            {TEST_SCHEDULE_TEMPLATES.map((tpl) => <option key={tpl.id} value={tpl.id}>{tpl.schedule.title}</option>)}
          </select>
          {schedule.rows.length > 0 && (
            <button onClick={() => save(true)} disabled={saving} className="flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60">
              <Trash2 size={14} aria-hidden /> {t('admin.testSchedule.remove')}
            </button>
          )}
          <button onClick={() => save(false)} disabled={saving || schedule.rows.length === 0}
            className="flex items-center gap-2 rounded-xl bg-[#025036] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#03643f] disabled:opacity-60">
            {saving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Save size={14} aria-hidden />} {t('admin.testSchedule.save')}
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('admin.testSchedule.heading')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('admin.testSchedule.description', { course: courseName })}</p>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-slate-600">{t('admin.testSchedule.title')}
          <input className={`${input} mt-1`} value={schedule.title} maxLength={120} placeholder={t('course.testSchedule.defaultTitle')} onChange={(e) => setSchedule((s) => ({ ...s, title: e.target.value }))} />
        </label>
        <label className="text-xs font-bold text-slate-600">{t('admin.testSchedule.subtitle')}
          <input className={`${input} mt-1`} value={schedule.subtitle} maxLength={160} placeholder={t('admin.testSchedule.subtitlePlaceholder')} onChange={(e) => setSchedule((s) => ({ ...s, subtitle: e.target.value }))} />
        </label>
        <div className="sm:col-span-2">
          <p className="text-xs font-bold text-slate-600">{t('admin.testSchedule.subjects')}</p>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {schedule.subjects.map((subject, k) => (
              <input key={k} aria-label={t('admin.testSchedule.subjectN', { n: k + 1 })} className={input} value={subject} maxLength={40}
                onChange={(e) => setSchedule((s) => ({ ...s, subjects: s.subjects.map((x, j) => (j === k ? e.target.value : x)) }))} />
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-2 py-3 w-8">#</th>
              <th className="px-2 py-3 w-[140px]">{t('course.testSchedule.columns.date')}</th>
              <th className="px-2 py-3 w-[140px]">{t('course.testSchedule.columns.test')}</th>
              <th className="px-2 py-3 w-[110px]">{t('admin.testSchedule.kind')}</th>
              <th className="px-2 py-3">{t('admin.testSchedule.syllabus')}</th>
              <th className="px-2 py-3 w-[92px]" aria-label={t('admin.testSchedule.actions')} />
            </tr>
          </thead>
          <tbody>
            {schedule.rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">{t('admin.testSchedule.empty')}</td></tr>
            )}
            {schedule.rows.map((row, i) => {
              const merged = row.syllabus.length <= 1;
              return (
                <tr key={i} className="border-t border-slate-100 align-top">
                  <td className="px-2 py-3 font-bold text-slate-400">{i + 1}</td>
                  <td className="px-2 py-2"><input type="date" aria-label={t('course.testSchedule.columns.date')} className={input} value={row.date} onChange={(e) => setRow(i, { date: e.target.value })} /></td>
                  <td className="px-2 py-2"><input aria-label={t('course.testSchedule.columns.test')} className={input} value={row.testType} maxLength={60} onChange={(e) => setRow(i, { testType: e.target.value })} /></td>
                  <td className="px-2 py-2">
                    <select aria-label={t('admin.testSchedule.kind')} className={input} value={row.kind} onChange={(e) => setRow(i, { kind: e.target.value as TestScheduleKind })}>
                      {KINDS.map((k) => <option key={k} value={k}>{t(`admin.testSchedule.kinds.${k}`)}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                      <input type="checkbox" checked={merged} onChange={(e) => setRow(i, { syllabus: e.target.checked ? [row.syllabus.find(Boolean) || ''] : schedule.subjects.map((_, k) => row.syllabus[k] || '') })} />
                      {t('admin.testSchedule.sameForAll')}
                    </label>
                    {merged
                      ? <input aria-label={t('admin.testSchedule.syllabus')} className={input} value={row.syllabus[0] || ''} maxLength={400} onChange={(e) => setRow(i, { syllabus: [e.target.value] })} />
                      : <div className="grid gap-1.5 sm:grid-cols-2">{schedule.subjects.map((subject, k) => (
                          <textarea key={k} rows={2} aria-label={subject} placeholder={subject} className={input} value={row.syllabus[k] || ''} maxLength={400} onChange={(e) => setCell(i, k, e.target.value)} />
                        ))}</div>}
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('admin.testSchedule.moveUp')} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowUp size={14} /></button>
                      <button type="button" onClick={() => move(i, 1)} disabled={i === schedule.rows.length - 1} aria-label={t('admin.testSchedule.moveDown')} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowDown size={14} /></button>
                      <button type="button" onClick={() => setSchedule((s) => ({ ...s, rows: s.rows.filter((_, j) => j !== i) }))} aria-label={t('admin.testSchedule.deleteRow')} className="rounded-md p-1.5 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 p-3">
          <button onClick={addRow} className="flex items-center gap-2 rounded-xl border border-[#025036]/30 px-3 py-2 text-xs font-bold text-[#025036] hover:bg-emerald-50">
            <Plus size={14} aria-hidden /> {t('admin.testSchedule.addRow')}
          </button>
          {schedule.rows.length === 0 && (
            <button onClick={() => loadTemplate(TEST_SCHEDULE_TEMPLATES[0].id)} className="flex items-center gap-2 rounded-xl bg-[#FFF8E6] px-3 py-2 text-xs font-bold text-[#7a5200] hover:bg-[#FFEFC2]">
              <Wand2 size={14} aria-hidden /> {t('admin.testSchedule.useNeetTemplate')}
            </button>
          )}
        </div>
      </div>

      {schedule.rows.some((r) => r.date) && (
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><CalendarPlus size={14} aria-hidden /> {t('admin.testSchedule.preview')}</p>
          <TestSchedulePlanner schedule={{ ...schedule, rows: schedule.rows.filter((r) => r.date) }} />
        </div>
      )}
    </div>
  );
}
