"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BookMarked, CheckCircle, FileText, Loader2, Play, PlayCircle } from 'lucide-react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Button } from '@/components/ui/Button.jsx';
import ResourceViewerModal from '@/components/ui/ResourceViewerModal.jsx';
import { studentAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';
import { NURSING_GOAL } from '@/lib/examGoals';
import { REVISION_CLASS_OPTIONS, REVISION_SUBJECT_OPTIONS, STUDENT_CLASS_OPTIONS, toStudentClass, splitTitle } from '@/lib/revision';

type RevisionExam = {
  _id: string; title: string; totalQuestions?: number; totalMarks?: number;
  settings?: { durationMinutes?: number; startTime?: string; endTime?: string };
  submissionStatus?: string; score?: number | null; revisionSubject?: string | null;
};
type RevisionMaterial = { _id: string; title: string; description?: string; type: string; fileUrl?: string; revisionSubject?: string | null };
type RevisionData = { classKey: string | null; studentClass?: string; exams: RevisionExam[]; materials: RevisionMaterial[] };

const EMPTY: RevisionData = { classKey: null, exams: [], materials: [] };
// Items the admin has not given a subject are grouped under this tab.
const OTHER = 'OTHER';
const SUBJECT_TABS = [...REVISION_SUBJECT_OPTIONS, { key: OTHER, label: 'student.revision.otherSubject' }];
const subjectOf = (item: { revisionSubject?: string | null }) => item.revisionSubject || OTHER;

// A test can be started while its window is open (or it has no window).
const isOpen = (exam: RevisionExam) => {
  const now = Date.now();
  const start = exam.settings?.startTime ? new Date(exam.settings.startTime).getTime() : NaN;
  const end = exam.settings?.endTime ? new Date(exam.settings.endTime).getTime() : NaN;
  return !(Number.isFinite(start) && now < start) && !(Number.isFinite(end) && now > end);
};

/** Student Revision section: revision tests and materials for the student's class. */
export default function StudentRevisionPage() {
  const router = useRouter();
  const [data, setData] = useState<RevisionData | null>(null);
  const [tab, setTab] = useState<'tests' | 'materials'>('tests');
  const [subject, setSubject] = useState<string | null>(null);
  const [pickingClass, setPickingClass] = useState(false);
  const [savingClass, setSavingClass] = useState(false);
  const [viewing, setViewing] = useState<RevisionMaterial | null>(null);

  useEffect(() => {
    studentAPI.getRevision()
      .then((res: { data?: { data?: RevisionData } }) => setData(res.data?.data || EMPTY))
      .catch(() => { toast.error(t('student.revision.loadFailed')); setData(EMPTY); });
  }, []);

  // Saves the class on the profile (the API merges metadata, so other fields
  // stay), keeps the cached user in step, then loads that class's content.
  const saveClass = async (studentClass: string) => {
    setSavingClass(true);
    try {
      await studentAPI.updateMe({ metadata: { studentClass } });
      try {
        const cached = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...cached, metadata: { ...(cached.metadata || {}), studentClass } }));
      } catch { /* the cache is only a convenience */ }
      const res = await studentAPI.getRevision();
      setData(res.data?.data || EMPTY);
      setSubject(null);
      setPickingClass(false);
      toast.success(t('student.revision.classSaved'));
    } catch {
      toast.error(t('student.revision.classSaveFailed'));
    } finally {
      setSavingClass(false);
    }
  };

  if (!data) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-primary-600" aria-hidden /></div>;
  }

  const classOption = REVISION_CLASS_OPTIONS.find((o) => o.key === data.classKey);
  const subtitle = classOption ? t('student.revision.subtitle', { className: t(classOption.label) })
    : data.studentClass ? t('student.revision.noClassContent', { className: data.studentClass })
    : t('student.revision.noClass');

  const items = [...data.exams, ...data.materials];
  const subjectTabs = SUBJECT_TABS.filter((s) => items.some((item) => subjectOf(item) === s.key));
  const activeSubject = subjectTabs.some((s) => s.key === subject) ? subject : subjectTabs[0]?.key;
  const exams = data.exams.filter((e) => subjectOf(e) === activeSubject);
  const materials = data.materials.filter((m) => subjectOf(m) === activeSubject);
  const showPicker = !data.classKey || pickingClass;
  const tabBtn = (key: 'tests' | 'materials', label: string, count: number) => (
    <button type="button" onClick={() => setTab(key)} aria-pressed={tab === key}
      className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${tab === key ? 'bg-white text-primary-700 shadow' : 'text-gray-500 hover:text-gray-700'}`}>
      {label} <span className="ml-1 text-xs text-gray-400">{count}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('student.revision.title')}
        subtitle={subtitle}
        // Nursing content follows the goal, so changing the class would do nothing.
        actions={data.classKey && data.classKey !== NURSING_GOAL && !pickingClass ? <Button variant="outline" size="sm" onClick={() => setPickingClass(true)}>{t('student.revision.changeClass')}</Button> : undefined}
      />
      {showPicker && (
        <div role="group" aria-label={t('student.profile.classLabel')} className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-white p-4">
          {STUDENT_CLASS_OPTIONS.map((c) => {
            const selected = toStudentClass(data.studentClass) === c.value;
            return (
              <button key={c.value} type="button" disabled={savingClass} aria-pressed={selected} onClick={() => saveClass(c.value)}
                className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${selected ? 'border-primary-600 bg-primary-50 text-primary-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                {t(c.label)}
              </button>
            );
          })}
        </div>
      )}
      {data.classKey && items.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-gray-500">
          <BookMarked className="h-10 w-10 text-gray-300" aria-hidden />
          <p>{t('student.revision.noClassContent', { className: t(classOption?.label || '') })}</p>
        </div>
      )}
      {data.classKey && items.length > 0 && (
        <>
          <div role="group" aria-label={t('student.revision.subjectsLabel')} className="flex gap-2 overflow-x-auto overflow-y-hidden border-b border-gray-200">
            {subjectTabs.map((s) => (
              <button key={s.key} type="button" aria-pressed={activeSubject === s.key} onClick={() => setSubject(s.key)}
                className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 py-2 text-sm font-bold transition-colors ${activeSubject === s.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                {t(s.label)}
              </button>
            ))}
          </div>
          <div className="flex w-fit rounded-xl bg-gray-100 p-1">
            {tabBtn('tests', t('student.revision.tests'), exams.length)}
            {tabBtn('materials', t('student.revision.materials'), materials.length)}
          </div>

          {tab === 'tests' && (exams.length === 0 ? (
            <p className="py-12 text-center text-gray-500">{t('student.revision.noTests')}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {exams.map((exam) => {
                const { name, series } = splitTitle(exam.title);
                const done = exam.submissionStatus === 'SUBMITTED' || exam.submissionStatus === 'AUTO_SUBMITTED';
                return (
                  <div key={exam._id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5">
                    <span className="mb-2 w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">{t('admin.revision.badge')}</span>
                    {series && <p className="text-xs font-semibold text-gray-500">{series}</p>}
                    <h3 className="text-lg font-bold text-gray-900">{name}</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {t('student.revision.testMeta', { questions: exam.totalQuestions || 0, marks: exam.totalMarks || 0, minutes: exam.settings?.durationMinutes || 0 })}
                    </p>
                    {done && exam.score != null && (
                      <p className="mt-3 rounded-lg bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-800">{t('student.revision.score', { score: exam.score, total: exam.totalMarks || 0 })}</p>
                    )}
                    <div className="mt-auto pt-4">
                      {done ? (
                        <Button variant="primary" className="w-full" icon={CheckCircle} onClick={() => router.push(`/student/exams/${exam._id}/analysis`)}>{t('student.revision.viewResult')}</Button>
                      ) : isOpen(exam) ? (
                        <Button variant="gradient" className="w-full" icon={Play} onClick={() => router.push(`/student/exams/${exam._id}/play`)}>
                          {exam.submissionStatus === 'IN_PROGRESS' ? t('student.revision.resume') : t('student.revision.start')}
                        </Button>
                      ) : (
                        <Button variant="outline" className="w-full" disabled>{t('student.revision.notOpen')}</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {tab === 'materials' && (materials.length === 0 ? (
            <p className="py-12 text-center text-gray-500">{t('student.revision.noMaterials')}</p>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
              {materials.map((m) => {
                const { name, series } = splitTitle(m.title);
                return (
                <li key={m._id}>
                  <button type="button" onClick={() => setViewing(m)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                    {m.type === 'VIDEO' ? <PlayCircle className="shrink-0 text-primary-600" aria-hidden /> : <FileText className="shrink-0 text-red-500" aria-hidden />}
                    <span className="min-w-0">
                      {series && <span className="block text-xs font-semibold text-gray-500">{series}</span>}
                      <span className="block font-semibold text-gray-900">{name}</span>
                      {m.description && <span className="block truncate text-xs text-gray-500">{m.description}</span>}
                    </span>
                  </button>
                </li>
                );
              })}
            </ul>
          ))}
        </>
      )}
      {viewing && <ResourceViewerModal resource={viewing} onClose={() => setViewing(null)} hideDownload={true} />}
    </div>
  );
}
