"use client";

import { CalendarDays, CheckCircle2, Clock3, Flag, Trophy } from 'lucide-react';
import { t } from '@/lib/i18n';

export type PlannerRow = { date: string; testType: string; kind?: string; syllabus?: string[] };
export type PlannerSchedule = { title?: string; subtitle?: string; subjects?: string[]; rows?: PlannerRow[] };

const TZ = 'Asia/Kolkata';
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
const fmtDate = (d: Date) => new Intl.DateTimeFormat('en-IN', { timeZone: TZ, day: '2-digit', month: 'short' }).format(d);
const fmtDay = (d: Date) => new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'short' }).format(d);

// Row tint per test kind: majors and full mocks stand out like on a printed schedule.
const KIND_STYLE: Record<string, { row: string; chip: string }> = {
  MINOR: { row: 'bg-white', chip: 'bg-emerald-50 text-[#025036] border-emerald-200' },
  MAJOR: { row: 'bg-[#025036]/[0.06]', chip: 'bg-[#025036] text-white border-[#025036]' },
  FULL: { row: 'bg-[#025036]/[0.06]', chip: 'bg-[#025036] text-white border-[#025036]' },
  SUBJECT: { row: 'bg-[#E5A00D]/[0.08]', chip: 'bg-[#E5A00D] text-[#3d2a00] border-[#E5A00D]' },
};

const TH = 'px-3 py-3 bg-[#025036] text-white font-bold';

/** Spread a row's syllabus over the subject columns; one cell means "same for every subject". */
function cells(row: PlannerRow, columns: number) {
  const s = (row.syllabus || []).filter((c) => c != null);
  if (s.length <= 1) return { merged: s[0] || '', list: [] as string[] };
  return { merged: '', list: Array.from({ length: columns }, (_, i) => s[i] || '—') };
}

/**
 * Course test-series planner: date, day, test type and per-subject syllabus,
 * with the next upcoming test highlighted. Renders nothing without rows.
 */
export function TestSchedulePlanner({ schedule }: { schedule?: PlannerSchedule | null }) {
  const subjects = schedule?.subjects?.length ? schedule.subjects : [];
  const rows = (schedule?.rows || [])
    .map((r) => ({ ...r, d: new Date(r.date) }))
    .filter((r) => !Number.isNaN(r.d.getTime()))
    .sort((a, b) => a.d.getTime() - b.d.getTime());
  if (rows.length === 0) return null;

  const today = dayKey(new Date());
  const nextIndex = rows.findIndex((r) => dayKey(r.d) >= today);
  const count = (kind: string) => rows.filter((r) => (r.kind || 'MINOR') === kind).length;
  const stats: [number, string][] = [
    [rows.length, t('course.testSchedule.stats.total')],
    [count('MINOR'), t('course.testSchedule.stats.minor')],
    [count('MAJOR'), t('course.testSchedule.stats.major')],
    [count('FULL') + count('SUBJECT'), t('course.testSchedule.stats.full')],
  ];
  const next = nextIndex >= 0 ? rows[nextIndex] : null;

  return (
    <section aria-labelledby="test-schedule-title" className="rounded-[28px] overflow-hidden border border-[#025036]/15 bg-[#F7FAF8] shadow-sm">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#025036] via-[#014430] to-[#025036] px-5 py-7 sm:px-8 sm:py-8 text-white">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border-[26px] border-[#E5A00D]/20" />
        <div className="relative z-10">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#F4C04E]">
            <CalendarDays size={14} aria-hidden /> {t('course.testSchedule.eyebrow')}
          </p>
          <h2 id="test-schedule-title" className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">
            {schedule?.title || t('course.testSchedule.defaultTitle')}
          </h2>
          {schedule?.subtitle && <p className="mt-2 text-sm text-emerald-100/90">{schedule.subtitle}</p>}
          {next && (
            <p className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">
              <Clock3 size={13} aria-hidden className="text-[#F4C04E]" />
              {t('course.testSchedule.nextTest', { test: next.testType, date: `${fmtDate(next.d)}, ${fmtDay(next.d)}` })}
            </p>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="rounded-2xl border border-[#025036]/10 bg-white p-4">
              <div className="text-2xl sm:text-3xl font-extrabold text-[#025036]">{value}</div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
            </div>
          ))}
        </div>

        {/* Wide screens: printed-schedule style table. The course page gives the
            planner a 2/3 column, so the table only fits from xl upwards. */}
        <div className="hidden xl:block overflow-hidden rounded-2xl border border-[#025036]/15 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              {/* globals.css gives every th a light background, so the colour sits on the cells. */}
              <thead className="text-[11px] uppercase tracking-wider">
                <tr>
                  <th scope="col" className={`${TH} w-[76px]`}>{t('course.testSchedule.columns.date')}</th>
                  <th scope="col" className={`${TH} w-[52px]`}>{t('course.testSchedule.columns.day')}</th>
                  <th scope="col" className={`${TH} w-[120px]`}>{t('course.testSchedule.columns.test')}</th>
                  {subjects.map((s) => <th key={s} scope="col" className={TH}>{s}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const kind = KIND_STYLE[row.kind || 'MINOR'] || KIND_STYLE.MINOR;
                  const past = nextIndex === -1 || i < nextIndex;
                  const c = cells(row, subjects.length);
                  return (
                    <tr key={`${row.testType}-${i}`} className={`border-t border-[#025036]/10 align-top ${kind.row} ${past ? 'opacity-60' : ''} ${i === nextIndex ? 'ring-2 ring-inset ring-[#E5A00D]' : ''}`}>
                      <td className="px-3 py-3 font-bold text-slate-800 whitespace-nowrap">{fmtDate(row.d)}</td>
                      <td className="px-3 py-3 text-slate-500">{fmtDay(row.d)}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-extrabold whitespace-nowrap ${kind.chip}`}>
                          {past && <CheckCircle2 size={12} aria-label={t('course.testSchedule.done')} />}
                          {row.testType}
                        </span>
                      </td>
                      {c.merged || subjects.length === 0
                        ? <td colSpan={Math.max(1, subjects.length)} className="px-3 py-3 text-center font-semibold text-[#025036]">{c.merged}</td>
                        : c.list.map((cell, j) => <td key={j} className="px-3 py-3 leading-relaxed text-slate-700">{cell}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Phones, tablets and laptops: one card per test */}
        <ol className="xl:hidden grid items-start gap-3 sm:grid-cols-2">
          {rows.map((row, i) => {
            const kind = KIND_STYLE[row.kind || 'MINOR'] || KIND_STYLE.MINOR;
            const past = nextIndex === -1 || i < nextIndex;
            const c = cells(row, subjects.length);
            return (
              <li key={`${row.testType}-${i}`} className={`rounded-2xl border border-[#025036]/15 p-4 ${kind.row} ${past ? 'opacity-60' : ''} ${i === nextIndex ? 'ring-2 ring-[#E5A00D]' : ''}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-extrabold ${kind.chip}`}>
                    {row.kind === 'FULL' ? <Trophy size={12} aria-hidden /> : row.kind === 'MAJOR' ? <Flag size={12} aria-hidden /> : null}
                    {row.testType}
                  </span>
                  <span className="text-xs font-bold text-slate-600">{fmtDate(row.d)} · {fmtDay(row.d)}</span>
                </div>
                {c.merged
                  ? <p className="mt-3 text-sm font-semibold text-[#025036]">{c.merged}</p>
                  : <dl className="mt-3 space-y-2">{c.list.map((cell, j) => (
                      <div key={j}><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{subjects[j]}</dt><dd className="text-sm text-slate-700">{cell}</dd></div>
                    ))}</dl>}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default TestSchedulePlanner;
