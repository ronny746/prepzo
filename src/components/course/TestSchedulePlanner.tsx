"use client";

import { Check, Clock3 } from 'lucide-react';
import { t } from '@/lib/i18n';

export type PlannerRow = { date: string; testType: string; kind?: string; syllabus?: string[] };
export type PlannerSchedule = { title?: string; subtitle?: string; subjects?: string[]; rows?: PlannerRow[] };

type Row = PlannerRow & { d: Date; key: string; index: number; kind: string };
type Group = { id: string; kind: 'block' | 'sprint' | 'rest'; rows: Row[] };

const TZ = 'Asia/Kolkata';
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: TZ, ...o }).format(d);
const DAY_MS = 86_400_000;

// Test kinds: one colour each, always paired with a written label (never colour alone).
const KIND = {
  MINOR: { dot: 'bg-[#7FB89F]', chip: 'bg-[#E8F3EE] text-[#025036]', seg: 'bg-[#9CCBB6]' },
  // White on the emerald header (an emerald segment would vanish into it); the legend dot matches.
  MAJOR: { dot: 'bg-white ring-2 ring-[#025036]', chip: 'bg-[#025036] text-white', seg: 'bg-white' },
  FULL: { dot: 'bg-[#E5A00D]', chip: 'bg-[#E5A00D] text-[#3D2A00]', seg: 'bg-[#E5A00D]' },
  SUBJECT: { dot: 'bg-[#F2C76B]', chip: 'bg-[#FCEFD0] text-[#6B4A00]', seg: 'bg-[#F2C76B]' },
} as const;
const kindOf = (k?: string) => (k && k in KIND ? (k as keyof typeof KIND) : 'MINOR');

// Subject accents help the eye find "my subject" down a long list; the name is always shown.
const SUBJECT_DOT = ['bg-sky-500', 'bg-orange-500', 'bg-emerald-600', 'bg-rose-500', 'bg-violet-500', 'bg-teal-500'];

/**
 * Split the series into the blocks students actually experience: chapter-wise
 * minors closed by a cumulative major, then a final sprint of full-syllabus and
 * full-subject tests. Schedules without majors stay one plain list.
 */
function groupRows(rows: Row[]): Group[] {
  const groups: Group[] = [];
  let current: Row[] = [];
  rows.forEach((row) => {
    current.push(row);
    if (row.kind === 'MAJOR') {
      groups.push({ id: `b${groups.length}`, kind: 'block', rows: current });
      current = [];
    }
  });
  if (current.length) {
    const sprint = current.every((r) => r.kind === 'FULL' || r.kind === 'SUBJECT');
    groups.push({ id: 'last', kind: sprint && groups.length ? 'sprint' : 'rest', rows: current });
  }
  return groups;
}

function countdown(target: Date, today: string) {
  const days = Math.round((Date.parse(dayKey(target)) - Date.parse(today)) / DAY_MS);
  if (days <= 0) return t('course.testSchedule.today');
  if (days === 1) return t('course.testSchedule.tomorrow');
  return t('course.testSchedule.inDays', { n: days });
}

function DateBlock({ d, emphasis }: { d: Date; emphasis: boolean }) {
  return (
    <div className={`flex w-14 shrink-0 flex-col items-center self-start rounded-xl py-2 ${emphasis ? 'bg-[#025036] text-white' : 'bg-white text-[#003B2A] ring-1 ring-[#025036]/12'}`}>
      <span className="text-[10px] font-bold uppercase tracking-wide opacity-80">{fmt(d, { month: 'short' })}</span>
      <span className="text-xl font-extrabold leading-tight tabular-nums">{fmt(d, { day: 'numeric' })}</span>
      <span className="text-[10px] font-semibold opacity-75">{fmt(d, { weekday: 'short' })}</span>
    </div>
  );
}

/**
 * Course test-series planner: a series map that explains the test types, then
 * the schedule grouped into blocks (minors → major) and a final sprint, with
 * the next test highlighted. Renders nothing without rows.
 */
export function TestSchedulePlanner({ schedule }: { schedule?: PlannerSchedule | null }) {
  const subjects = schedule?.subjects?.length ? schedule.subjects : [];
  const rows: Row[] = (schedule?.rows || [])
    .map((r, i) => ({ ...r, d: new Date(r.date), key: `${r.testType}-${i}`, index: 0, kind: kindOf(r.kind) }))
    .filter((r) => !Number.isNaN(r.d.getTime()))
    .sort((a, b) => a.d.getTime() - b.d.getTime())
    .map((r, i) => ({ ...r, index: i }));
  if (rows.length === 0) return null;

  const today = dayKey(new Date());
  const nextIndex = rows.findIndex((r) => dayKey(r.d) >= today);
  const next = nextIndex >= 0 ? rows[nextIndex] : null;
  const done = nextIndex === -1 ? rows.length : nextIndex;
  const groups = groupRows(rows);
  const presentKinds = (Object.keys(KIND) as (keyof typeof KIND)[]).filter((k) => rows.some((r) => r.kind === k));
  const isDone = (r: Row) => nextIndex === -1 || r.index < nextIndex;
  let blockNo = 0;

  return (
    <section aria-labelledby="test-schedule-title" className="overflow-hidden rounded-[28px] border border-[#025036]/12 bg-[#F6FAF7] shadow-[0_8px_30px_-12px_rgba(2,80,54,0.25)]">
      {/* Header: what this is, and the one thing a student needs now */}
      <header className="relative overflow-hidden bg-[#025036] px-5 pb-6 pt-6 text-white sm:px-8 sm:pt-8">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full border-[36px] border-[#E5A00D]/15" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h2 id="test-schedule-title" className="text-2xl font-extrabold leading-tight [text-wrap:balance] sm:text-3xl">
              {schedule?.title || t('course.testSchedule.defaultTitle')}
            </h2>
            {schedule?.subtitle && <p className="mt-1.5 text-sm text-[#CFE6DB]">{schedule.subtitle}</p>}
          </div>
          {next ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <Clock3 size={20} aria-hidden className="shrink-0 text-[#F4C04E]" />
              <div>
                <p className="text-[11px] font-semibold text-[#CFE6DB]">{t('course.testSchedule.nextLabel')} · {countdown(next.d, today)}</p>
                <p className="text-base font-extrabold">{next.testType} <span className="font-semibold text-[#CFE6DB]">· {fmt(next.d, { day: 'numeric', month: 'short', weekday: 'short' })}</span></p>
              </div>
            </div>
          ) : (
            <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold ring-1 ring-white/15">{t('course.testSchedule.allDone')}</p>
          )}
        </div>

        {/* Series map: every test as one segment, so the shape of the series is visible at a glance */}
        <div className="relative mt-6">
          <div className="flex h-3 gap-[3px]" role="img" aria-label={t('course.testSchedule.mapLabel', { done, total: rows.length })}>
            {rows.map((r) => (
              <span key={r.key} title={`${r.testType} · ${fmt(r.d, { day: 'numeric', month: 'short' })}`}
                className={`flex-1 rounded-[3px] ${KIND[kindOf(r.kind)].seg} ${isDone(r) ? 'opacity-35' : ''} ${r.index === nextIndex ? 'ring-2 ring-white ring-offset-1 ring-offset-[#025036]' : ''}`} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-semibold text-[#CFE6DB]">
            <span>{fmt(rows[0].d, { day: 'numeric', month: 'short' })}</span>
            <span>{t('course.testSchedule.progress', { done, total: rows.length })}</span>
            <span>{fmt(rows[rows.length - 1].d, { day: 'numeric', month: 'short' })}</span>
          </div>
        </div>
      </header>

      {/* Legend: what each test type means, in one line each */}
      <dl className="grid gap-x-6 gap-y-3 border-b border-[#025036]/10 bg-white px-5 py-4 sm:grid-cols-2 sm:px-8">
        {presentKinds.map((k) => (
          <div key={k} className="flex items-start gap-2.5">
            <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${KIND[k].dot}`} />
            <div className="text-sm leading-snug">
              <dt className="inline font-bold text-[#003B2A]">{t(`course.testSchedule.kinds.${k}.name`)} </dt>
              <dd className="inline text-slate-600">
                {t(`course.testSchedule.kinds.${k}.what`)} <span className="font-semibold text-slate-500">({rows.filter((r) => r.kind === k).length})</span>
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="space-y-8 px-4 py-6 sm:px-8">
        {groups.map((group) => {
          const first = group.rows[0];
          const last = group.rows[group.rows.length - 1];
          const range = `${fmt(first.d, { day: 'numeric', month: 'short' })} – ${fmt(last.d, { day: 'numeric', month: 'short' })}`;
          const containsNext = next != null && group.rows.includes(next);
          const groupDone = group.rows.every(isDone);

          if (group.kind === 'sprint') {
            return (
              <div key={group.id}>
                <GroupHeading title={t('course.testSchedule.sprintTitle')} range={range} note={t('course.testSchedule.sprintNote', { n: group.rows.length })} done={groupDone} current={containsNext} />
                <ol className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                  {group.rows.map((r) => {
                    const isNext = r.index === nextIndex;
                    return (
                      <li key={r.key} className={`relative rounded-2xl border p-3 ${isNext ? 'border-[#E5A00D] bg-[#FFF8E6] ring-2 ring-[#E5A00D]/40' : 'border-[#025036]/10 bg-white'} ${isDone(r) ? 'opacity-55' : ''}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${KIND[kindOf(r.kind)].chip}`}>{r.testType}</span>
                          {isDone(r) && <Check size={14} className="text-emerald-600" aria-label={t('course.testSchedule.done')} />}
                        </div>
                        <p className="mt-2 text-sm font-extrabold tabular-nums text-[#003B2A]">{fmt(r.d, { day: 'numeric', month: 'short' })} <span className="font-semibold text-slate-500">· {fmt(r.d, { weekday: 'short' })}</span></p>
                        {r.kind === 'SUBJECT' && r.syllabus?.[0] && <p className="mt-0.5 text-xs text-slate-600">{r.syllabus[0]}</p>}
                        {isNext && <span className="absolute -top-2 right-3 rounded-full bg-[#E5A00D] px-2 py-0.5 text-[10px] font-extrabold text-[#3D2A00]">{t('course.testSchedule.nextBadge')}</span>}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          }

          const minors = group.rows.filter((r) => r.kind === 'MINOR').length;
          const title = group.kind === 'block' ? t('course.testSchedule.blockTitle', { n: ++blockNo }) : t('course.testSchedule.restTitle');
          const note = group.kind === 'block' ? t('course.testSchedule.blockNote', { n: minors, major: last.testType }) : '';
          return (
            <div key={group.id}>
              <GroupHeading title={title} range={range} note={note} done={groupDone} current={containsNext} />
              <ol className="mt-3 space-y-2.5">
                {group.rows.map((r) => {
                  const isNext = r.index === nextIndex;
                  const cells = (r.syllabus || []).filter((c) => c != null);
                  const merged = cells.length <= 1;
                  const major = r.kind === 'MAJOR';
                  return (
                    <li key={r.key} className={`relative flex gap-3 rounded-2xl border p-3 sm:gap-4 sm:p-4 ${isNext ? 'border-[#E5A00D] bg-[#FFFBF0] ring-2 ring-[#E5A00D]/40' : major ? 'border-[#025036]/20 bg-[#EAF4EF]' : 'border-[#025036]/10 bg-white'} ${isDone(r) ? 'opacity-55' : ''}`}>
                      <DateBlock d={r.d} emphasis={major || isNext} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${KIND[kindOf(r.kind)].chip}`}>{r.testType}</span>
                          {isNext && <span className="rounded-full bg-[#E5A00D] px-2 py-0.5 text-[10px] font-extrabold text-[#3D2A00]">{t('course.testSchedule.nextBadge')} · {countdown(r.d, today)}</span>}
                          {isDone(r) && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Check size={13} aria-hidden /> {t('course.testSchedule.done')}</span>}
                        </div>
                        {merged ? (
                          <p className={`mt-2 text-sm ${major ? 'font-bold text-[#025036]' : 'text-slate-700'}`}>{cells[0]}</p>
                        ) : (
                          <dl className="mt-2.5 grid gap-x-5 gap-y-2 sm:grid-cols-2 xl:grid-cols-4">
                            {subjects.map((s, j) => (
                              <div key={s} className="flex items-start gap-2">
                                <span aria-hidden className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${SUBJECT_DOT[j % SUBJECT_DOT.length]}`} />
                                <div className="min-w-0 text-[13px] leading-snug">
                                  <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{s}</dt>
                                  <dd className="text-slate-800">{cells[j] || '—'}</dd>
                                </div>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function GroupHeading({ title, range, note, done, current }: { title: string; range: string; note: string; done: boolean; current?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[#025036]/10 pb-2">
      <h3 className="flex items-center gap-2 text-base font-extrabold text-[#003B2A] sm:text-lg">
        {title}
        {done && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800"><Check size={12} aria-hidden /> {t('course.testSchedule.blockDone')}</span>}
        {current && !done && <span className="rounded-full bg-[#FCEFD0] px-2 py-0.5 text-[11px] font-bold text-[#6B4A00]">{t('course.testSchedule.blockCurrent')}</span>}
      </h3>
      <p className="text-xs font-semibold text-slate-500">{range}{note ? ` · ${note}` : ''}</p>
    </div>
  );
}

export default TestSchedulePlanner;
