"use client";

import { useState, type ReactNode } from 'react';
import { CheckCircle, ChevronDown, ClipboardList, FileText, Lock, PlayCircle } from 'lucide-react';
import { t } from '@/lib/i18n';
import { groupByChapter, splitTitle, REVISION_SUBJECT_OPTIONS, type RevisionItem } from '@/lib/revision';

export type ChapterMaterial = RevisionItem & { type: string; description?: string; fileUrl?: string; locked?: boolean };
export type ChapterTest = RevisionItem & {
  totalQuestions?: number; totalMarks?: number; settings?: { durationMinutes?: number };
};

type Props<E, M> = {
  tests: E[];
  materials: M[];
  onOpenMaterial: (material: M) => void;
  /** The button (or link) at the end of a test row. */
  testAction: (test: E) => ReactNode;
  /** Extra line under a test, such as the score. */
  testNote?: (test: E) => ReactNode;
  materialNote?: (material: M) => ReactNode;
  isDone?: (test: E) => boolean;
};

// Items the admin has not given a subject are grouped under this tab.
const OTHER = 'OTHER';
const SUBJECT_TABS = [...REVISION_SUBJECT_OPTIONS, { key: OTHER, label: 'student.revision.otherSubject' }];
const subjectOf = (item: RevisionItem) => item.revisionSubject || OTHER;

/** Revision content in study order: subject tabs, units, then chapters with notes before tests. */
export default function RevisionChapters<E extends ChapterTest, M extends ChapterMaterial>({
  tests, materials, onOpenMaterial, testAction, testNote, materialNote, isDone,
}: Props<E, M>) {
  const [subject, setSubject] = useState<string | null>(null);
  // Units the user opened or closed by hand; the first unit starts open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const items: RevisionItem[] = [...tests, ...materials];
  const tabs = SUBJECT_TABS.filter((s) => items.some((item) => subjectOf(item) === s.key));
  const active = tabs.some((s) => s.key === subject) ? subject : tabs[0]?.key;
  const sections = groupByChapter(tests.filter((e) => subjectOf(e) === active), materials.filter((m) => subjectOf(m) === active));

  return (
    <div className="space-y-5">
      <div role="group" aria-label={t('student.revision.subjectsLabel')} className="flex gap-2 overflow-x-auto overflow-y-hidden border-b border-gray-200">
        {tabs.map((s) => (
          <button key={s.key} type="button" aria-pressed={active === s.key} onClick={() => setSubject(s.key)}
            className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 py-2 text-sm font-bold transition-colors ${active === s.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-600 hover:text-gray-800'}`}>
            {t(s.label)}
          </button>
        ))}
      </div>

      {sections.map((section, index) => {
        const id = `${active}|${section.name}`;
        // A subject without units is one plain list, so it needs no heading.
        const hasHeading = sections.length > 1 || Boolean(section.name);
        const open = !hasHeading || (toggled[id] ?? index === 0);
        return (
          <section key={id}>
            {hasHeading && (
              <h2>
                <button type="button" aria-expanded={open} onClick={() => setToggled((prev) => ({ ...prev, [id]: !open }))}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-gray-100">
                  <span className="min-w-0 flex-1 text-lg font-bold text-gray-900">{section.name || t('student.revision.chapters')}</span>
                  <span className="shrink-0 text-sm text-gray-600">{t('student.revision.chapterCount', { count: section.chapters.length })}</span>
                  <ChevronDown size={20} aria-hidden className={`shrink-0 text-gray-500 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
                </button>
              </h2>
            )}
            {open && (
              <ol className="mt-2 space-y-3">
                {section.chapters.map((chapter) => {
                  const done = Boolean(isDone) && chapter.tests.length > 0 && chapter.tests.every((e) => isDone!(e));
                  const about = chapter.materials.find((m) => m.description?.trim())?.description;
                  return (
                    <li key={chapter.key} className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                      <div className="flex items-start gap-3 px-4 py-3">
                        {chapter.number != null && (
                          <span className="mt-0.5 flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 px-1.5 text-sm font-bold text-primary-800">
                            {done ? <CheckCircle size={18} role="img" aria-label={t('student.revision.chapterDone')} /> : chapter.number}
                          </span>
                        )}
                        <div className="min-w-0">
                          <h3 className="break-words text-base font-bold leading-7 text-gray-900">{chapter.name}</h3>
                          {about && <p className="text-sm text-gray-600">{about}</p>}
                        </div>
                      </div>
                      <ul className="divide-y divide-gray-100 border-t border-gray-100">
                        {chapter.materials.map((m) => (
                          <li key={m._id}>
                            <button type="button" onClick={() => onOpenMaterial(m)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50">
                              {m.type === 'VIDEO' ? <PlayCircle size={20} className="shrink-0 text-primary-600" aria-hidden /> : <FileText size={20} className="shrink-0 text-red-600" aria-hidden />}
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-gray-900">{t(m.type === 'VIDEO' ? 'student.revision.video' : 'student.revision.notes')}</span>
                                {chapter.materials.length > 1 && <span className="block break-words text-sm text-gray-600">{splitTitle(m.title).name}</span>}
                              </span>
                              {materialNote?.(m)}
                              <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary-700">
                                {m.locked && <Lock size={16} aria-hidden />}
                                {t(m.locked ? 'student.revision.unlock' : 'student.revision.open')}
                              </span>
                            </button>
                          </li>
                        ))}
                        {chapter.tests.map((e) => (
                          <li key={e._id} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-2.5">
                            <ClipboardList size={20} className="shrink-0 text-primary-600" aria-hidden />
                            <div className="min-w-0 flex-1 basis-40">
                              <p className="text-sm font-semibold text-gray-900">{t('student.revision.test')}</p>
                              {chapter.tests.length > 1 && <p className="break-words text-sm text-gray-600">{splitTitle(e.title).name}</p>}
                              <p className="text-sm text-gray-600">
                                {t('student.revision.testMeta', { questions: e.totalQuestions || 0, marks: e.totalMarks || 0, minutes: e.settings?.durationMinutes || 0 })}
                              </p>
                              {testNote?.(e)}
                            </div>
                            {testAction(e)}
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
