"use client";

import { CalendarDays, CheckCircle2, Target, Zap } from 'lucide-react';
import { t } from '@/lib/i18n';

// Same planner as ARKE's Shakti course, in Prepzo colours. The phase and
// quarter tables are the course's schedule data; labels come from en.json.

type ShaktiPlannerProps = { onEnroll?: () => void; isEnrolled?: boolean };

/**
 * The JEE test-series planner belongs to the Josh (formerly Shakti) JEE course.
 * The NEET course is also named "Josh", so the course must be a JEE one too.
 */
export function isJoshJeeCourse(course?: { name?: string; tag?: string; targetExam?: string } | null) {
  const label = `${course?.name || ''} ${course?.tag || ''}`;
  return /(josh|shakti)/i.test(label) && /jee/i.test(`${label} ${course?.targetExam || ''}`);
}

const phases = [
  { level: '01', title: 'Launch and first look', dates: '25–29 Nov', tone: 'violet', copy: 'All 81 chapter tests open on day one, followed by a free full-syllabus mock.', items: [['25 Nov', 'LIVE', '81 chapter tests open'], ['29 Nov', 'FREE', 'All-India Mock']] },
  { level: '02', title: 'Revise by quarter', dates: '2–13 Dec', tone: 'blue', copy: 'Four part tests cover one syllabus quarter at a time.', items: [['02 Dec', 'PT1', 'Class 11 · first half'], ['06 Dec', 'PT2', 'Class 11 · second half'], ['09 Dec', 'PT3', 'Class 12 · first half'], ['13 Dec', 'PT4', 'Class 12 · second half']] },
  { level: '03', title: 'Second round and first mocks', dates: '16–30 Dec', tone: 'green', copy: 'Repeat each quarter at a higher level, then move into full papers over the break.', items: [['16 Dec', 'PT5', 'Q1 · round 2'], ['19 Dec', 'PT6', 'Q2 · round 2'], ['20 Dec', 'FT1', 'Full syllabus'], ['25 Dec', 'FT2', 'Full syllabus'], ['30 Dec', 'FT4', 'Full syllabus']] },
  { level: '04', title: 'Full-mock sprint', dates: '2–17 Jan', tone: 'green', copy: 'A full paper every second day, calibrated to real JEE Main shifts.', items: [['02 Jan', 'FT5', 'Full syllabus'], ['06 Jan', 'FT7', 'Full syllabus'], ['10 Jan', 'FT9', 'Toughest paper'], ['17 Jan', 'FT13', 'Final confidence paper']] },
  { level: '05', title: 'JEE Main Session 1', dates: '20–28 Jan', tone: 'gold', copy: 'Gap mocks keep preparation moving around the January exam window.', items: [['20–24 Jan', 'JEE', 'Session 1 exam days'], ['25 Jan', 'FT14', 'Gap mock'], ['26 Jan', 'FT15', 'Gap mock']] },
  { level: '06', title: 'Session 2 track', dates: '14–31 Mar', tone: 'navy', copy: 'Ten more full mocks after boards, ahead of Session 2 on 2–7 April.', items: [['14 Mar', 'FT16', 'Full syllabus'], ['21 Mar', 'FT19', 'Full syllabus'], ['31 Mar', 'FT25', 'Final full mock']] },
];

const quarters = [
  ['Q1', 'Class 11 · first half', 'Units, kinematics, laws of motion', 'Basic concepts, atom, periodic table', 'Quadratics, sequences, trigonometry'],
  ['Q2', 'Class 11 · second half', 'Gravitation, thermal physics, waves', 'Equilibrium, redox, GOC, hydrocarbons', 'Coordinate geometry, limits, statistics'],
  ['Q3', 'Class 12 · first half', 'Electrostatics, current, magnetism, AC', 'Solutions, electrochemistry, kinetics', 'Calculus basics, matrices, determinants'],
  ['Q4', 'Class 12 · second half', 'Optics, dual nature, atoms, nuclei', 'Organic, biomolecules, practical chemistry', 'Integration, vectors, 3D, probability'],
];

const toneClasses: Record<string, string> = {
  violet: 'bg-violet-50 text-violet-700 border-violet-200', blue: 'bg-blue-50 text-blue-700 border-blue-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200', gold: 'bg-amber-50 text-amber-800 border-amber-200', navy: 'bg-slate-100 text-[#025036] border-slate-200'
};

export function ShaktiPlanner({ onEnroll, isEnrolled }: ShaktiPlannerProps) {
  return <section className="rounded-[28px] overflow-hidden border border-[#D5E5DC] bg-[#F6FAF7] shadow-sm">
    <div className="bg-[#025036] px-5 py-7 sm:px-8 sm:py-9 text-white relative overflow-hidden">
      <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full border-[28px] border-[#E5A00D]/20" />
      <div className="relative z-10 max-w-3xl"><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#F4C04E]"><Zap size={14} /> {t('course.shakti.eyebrow')}</div><h2 className="mt-3 text-2xl sm:text-4xl font-extrabold leading-tight">{t('course.shakti.title')}</h2><p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#CFE6DB]">{t('course.shakti.intro')}</p><div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">{[t('course.shakti.chipLive'), t('course.shakti.chipSession1'), t('course.shakti.chipSession2')].map((chip) => <span key={chip} className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">{chip}</span>)}</div></div>
    </div>
    <div className="p-5 sm:p-8 space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{[['117',t('course.shakti.statTotal')],['81',t('course.shakti.statChapter')],['10',t('course.shakti.statPart')],['25',t('course.shakti.statFull')],['1',t('course.shakti.statFree')]].map(([value,label]) => <div key={label} className="rounded-2xl border border-[#D5E5DC] bg-white p-4"><div className="text-2xl sm:text-3xl font-extrabold text-[#025036]">{value}</div><div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-[#6B7486]">{label}</div></div>)}</div>
      <div><div className="flex items-end justify-between gap-4 mb-4"><div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#03643F]">{t('course.shakti.scheduleEyebrow')}</p><h3 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#025036]">{t('course.shakti.scheduleTitle')}</h3></div><CalendarDays className="hidden sm:block text-[#E5A00D]" size={28} /></div><div className="grid gap-3 md:grid-cols-2">{phases.map((phase) => <article key={phase.level} className="rounded-2xl border border-[#D5E5DC] bg-white p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div><span className={`inline-flex rounded-md border px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider ${toneClasses[phase.tone]}`}>{t('course.shakti.level', { n: phase.level })}</span><h4 className="mt-2 text-base font-extrabold text-[#025036]">{phase.title}</h4></div><span className="shrink-0 rounded-md bg-[#F6FAF7] px-2 py-1 text-[11px] font-bold text-[#6B7486]">{phase.dates}</span></div><p className="mt-2 text-xs leading-relaxed text-[#3C4A60]">{phase.copy}</p><div className="mt-4 grid gap-2">{phase.items.map(([date,tag,label]) => <div key={`${phase.level}-${tag}`} className="flex items-center gap-2 text-xs"><span className="w-16 shrink-0 font-mono font-bold text-[#6B7486]">{date}</span><span className={`rounded-md border px-2 py-1 font-extrabold ${toneClasses[phase.tone]}`}>{tag}</span><span className="truncate text-[#3C4A60]">{label}</span></div>)}</div></article>)}</div></div>
      <div><div className="mb-4"><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#03643F]">{t('course.shakti.getEyebrow')}</p><h3 className="mt-1 text-xl sm:text-2xl font-extrabold text-[#025036]">{t('course.shakti.getTitle')}</h3></div><div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-violet-200 bg-violet-50 p-5"><div className="text-4xl font-extrabold text-violet-700">81</div><h4 className="mt-2 font-extrabold text-[#025036]">{t('course.shakti.chapterTests')}</h4><p className="mt-1 text-xs text-[#3C4A60]">{t('course.shakti.chapterSpec')}</p></div><div className="rounded-2xl border border-blue-200 bg-blue-50 p-5"><div className="text-4xl font-extrabold text-blue-700">10</div><h4 className="mt-2 font-extrabold text-[#025036]">{t('course.shakti.partTests')}</h4><p className="mt-1 text-xs text-[#3C4A60]">{t('course.shakti.partSpec')}</p></div><div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><div className="text-4xl font-extrabold text-emerald-700">25</div><h4 className="mt-2 font-extrabold text-[#025036]">{t('course.shakti.fullMocks')}</h4><p className="mt-1 text-xs text-[#3C4A60]">{t('course.shakti.fullSpec')}</p></div></div></div>
      <div className="overflow-hidden rounded-2xl border border-[#D5E5DC] bg-white"><div className="border-b border-[#D5E5DC] bg-[#025036] px-4 py-3 text-sm font-extrabold text-white">{t('course.shakti.mapTitle')}</div><div className="overflow-x-auto"><table className="min-w-[720px] w-full text-left text-xs"><thead className="bg-[#F6FAF7] text-[10px] uppercase tracking-wider text-[#6B7486]"><tr><th className="px-4 py-3">{t('course.shakti.colQuarter')}</th><th className="px-4 py-3">{t('course.shakti.colPhysics')}</th><th className="px-4 py-3">{t('course.shakti.colChemistry')}</th><th className="px-4 py-3">{t('course.shakti.colMaths')}</th></tr></thead><tbody>{quarters.map((row) => <tr key={row[0]} className="border-t border-[#D5E5DC]"><th className="px-4 py-3 align-top font-extrabold text-[#025036]">{row[0]}<span className="mt-1 block font-normal text-[#6B7486]">{row[1]}</span></th>{row.slice(2).map((cell) => <td key={cell} className="px-4 py-3 align-top leading-relaxed text-[#3C4A60]">{cell}</td>)}</tr>)}</tbody></table></div></div>
      <div className="flex flex-col gap-4 rounded-2xl bg-[#025036] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><div className="flex items-center gap-2 text-sm font-extrabold text-white"><Target size={18} className="text-[#F4C04E]" /> {t('course.shakti.ctaTitle')}</div><p className="mt-1 text-xs text-[#CFE6DB]">{t('course.shakti.ctaText')}</p></div>{onEnroll && !isEnrolled && <button onClick={onEnroll} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E5A00D] px-5 py-3 text-sm font-extrabold text-[#025036] transition hover:bg-[#F4C04E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C04E]"><CheckCircle2 size={16} /> {t('course.shakti.enrol')}</button>}{isEnrolled && <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-3 text-sm font-extrabold text-emerald-200"><CheckCircle2 size={16} /> {t('course.shakti.enrolled')}</span>}</div>
    </div>
  </section>;
}
