"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BookOpen, ChevronRight, FileCheck, GraduationCap, ListOrdered, Loader2, Plus, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Badge, Card, EmptyState } from '@/components/ui/index.jsx';
import { Button } from '@/components/ui/Button.jsx';
import RevisionChapters, { type ChapterMaterial, type ChapterTest } from '@/components/revision/RevisionChapters';
import ResourceViewerModal from '@/components/ui/ResourceViewerModal.jsx';
import { adminAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';
import { NURSING_GOAL } from '@/lib/examGoals';
import { REVISION_SUBJECT_OPTIONS } from '@/lib/revision';

type NursingExam = ChapterTest & { status?: string; accessMode?: string; revisionClass?: string | null };
type NursingMaterial = ChapterMaterial & { isActive?: boolean; revisionClass?: string | null };
type NursingCourse = { _id: string; name: string; isPublished?: boolean; targetExam?: string; targetExams?: string[] };
type ListTab = 'tests' | 'materials' | 'courses';
type Tab = 'chapters' | ListTab;
type Row = { id: string; title: string; meta: string; live?: boolean; to: string };

/** null while loading or when that list failed to load. */
type Lists = { tests: NursingExam[] | null; materials: NursingMaterial[] | null; courses: NursingCourse[] | null };

const TABS: { key: ListTab; icon: LucideIcon; createTo: string }[] = [
  { key: 'tests', icon: FileCheck, createTo: `/admin/exams/create?revisionClass=${NURSING_GOAL}` },
  { key: 'materials', icon: BookOpen, createTo: `/admin/study-materials?revisionClass=${NURSING_GOAL}` },
  { key: 'courses', icon: GraduationCap, createTo: `/admin/courses/builder?goal=${NURSING_GOAL}` },
];

const subjectLabel = (key?: string | null) => {
  const option = REVISION_SUBJECT_OPTIONS.find((o) => o.key === key);
  return t(option ? option.label : 'admin.revision.subjectNone');
};

/** Admin: every nursing test, study material and course in one place. */
export default function AdminNursingPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('chapters');
  const [viewing, setViewing] = useState<ChapterMaterial | null>(null);
  const [loading, setLoading] = useState(true);
  const [lists, setLists] = useState<Lists>({ tests: null, materials: null, courses: null });

  useEffect(() => {
    // Settled, not all: one list failing must not hide the other two.
    Promise.allSettled([adminAPI.getExams(), adminAPI.getResources(), adminAPI.getCourses()]).then((results) => {
      const [exams, resources, courses] = results.map((r) => {
        const list = r.status === 'fulfilled' ? r.value.data?.data : null;
        return Array.isArray(list) ? list : null;
      });
      setLists({
        tests: exams && exams.filter((e: NursingExam) => e.revisionClass === NURSING_GOAL),
        materials: resources && resources.filter((m: NursingMaterial) => m.revisionClass === NURSING_GOAL && m.type !== 'FOLDER'),
        courses: courses && courses.filter((c: NursingCourse) => c.targetExam === NURSING_GOAL || c.targetExams?.includes(NURSING_GOAL)),
      });
      if (!exams || !resources || !courses) toast.error(t('admin.nursing.loadFailed'));
      setLoading(false);
    });
  }, []);

  const rows: Record<ListTab, Row[]> = {
    tests: (lists.tests || []).map((e) => ({
      id: e._id,
      title: e.title,
      meta: t('admin.nursing.testMeta', {
        subject: subjectLabel(e.revisionSubject), questions: e.totalQuestions || 0, marks: e.totalMarks || 0,
        access: t(e.accessMode === 'FREE' ? 'admin.nursing.free' : 'admin.nursing.paid'),
      }),
      live: e.status === 'PUBLISHED',
      to: `/admin/exams/${e._id}/edit`,
    })),
    materials: (lists.materials || []).map((m) => ({
      id: m._id, title: m.title, meta: subjectLabel(m.revisionSubject), live: m.isActive !== false, to: '/admin/study-materials',
    })),
    courses: (lists.courses || []).map((c) => ({
      id: c._id, title: c.name, meta: t('common.goals.nursing.title'), live: c.isPublished !== false, to: `/admin/courses/${c._id}`,
    })),
  };
  // The chapter view has no list of its own; new notes are the first step there.
  const listTab: ListTab = tab === 'chapters' ? 'materials' : tab;
  const active = TABS.find((x) => x.key === listTab)!;
  const hasChapters = Boolean(lists.tests?.length || lists.materials?.length);
  const statusBadge = (live: boolean) => (
    <Badge variant={live ? 'success' : 'warning'} className="shrink-0">{t(live ? 'admin.nursing.published' : 'admin.nursing.draft')}</Badge>
  );
  const createButton = (
    <Button variant="gradient" icon={Plus} onClick={() => router.push(active.createTo)}>{t(`admin.nursing.${listTab}.create`)}</Button>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t('admin.nursing.title')} subtitle={t('admin.nursing.subtitle')} actions={createButton} />

      <div role="group" aria-label={t('admin.nursing.title')} className="flex w-fit max-w-full overflow-x-auto rounded-xl bg-gray-100 p-1">
        <button type="button" aria-pressed={tab === 'chapters'} onClick={() => setTab('chapters')}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${tab === 'chapters' ? 'bg-white text-primary-700 shadow' : 'text-gray-600 hover:text-gray-800'}`}>
          <ListOrdered size={16} aria-hidden />{t('admin.nursing.chapters.tab')}
        </button>
        {TABS.map(({ key }) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold transition-colors ${tab === key ? 'bg-white text-primary-700 shadow' : 'text-gray-600 hover:text-gray-800'}`}>
            {t(`admin.nursing.${key}.tab`)}
            {lists[key] && <span className="ml-1.5 text-xs text-gray-500">{rows[key].length}</span>}
          </button>
        ))}
      </div>

      {tab === 'chapters' && !loading && hasChapters ? (
        <RevisionChapters
          tests={lists.tests || []}
          materials={lists.materials || []}
          onOpenMaterial={setViewing}
          materialNote={(m: NursingMaterial) => statusBadge(m.isActive !== false)}
          testAction={(e: NursingExam) => (
            <>
              {statusBadge(e.status === 'PUBLISHED')}
              <Button variant="outline" size="sm" onClick={() => router.push(`/admin/exams/${e._id}/edit`)}>{t('admin.nursing.chapters.editTest')}</Button>
            </>
          )}
        />
      ) : (
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-14"><Loader2 className="animate-spin text-primary-600" aria-label={t('admin.nursing.loading')} /></div>
        ) : !lists[listTab] ? (
          <p className="py-14 text-center text-gray-600">{t('admin.nursing.loadFailed')}</p>
        ) : rows[listTab].length === 0 ? (
          <EmptyState icon={active.icon} title={t(`admin.nursing.${listTab}.empty`)} description={t(`admin.nursing.${listTab}.emptyHelp`)} action={createButton} />
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows[listTab].map((row) => (
              <li key={row.id}>
                <button type="button" onClick={() => router.push(row.to)} className="flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-gray-50">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-gray-900">{row.title}</span>
                    <span className="block text-sm text-gray-500">{row.meta}</span>
                  </span>
                  {row.live !== undefined && statusBadge(row.live)}
                  <ChevronRight size={18} className="shrink-0 text-gray-400" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      )}
      {viewing && <ResourceViewerModal resource={viewing} onClose={() => setViewing(null)} hideDownload={true} />}
    </div>
  );
}
