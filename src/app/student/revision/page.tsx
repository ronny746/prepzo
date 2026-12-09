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

type RevisionExam = {
  _id: string; title: string; totalQuestions?: number; totalMarks?: number;
  settings?: { durationMinutes?: number; startTime?: string; endTime?: string };
  submissionStatus?: string; score?: number | null;
};
type RevisionMaterial = { _id: string; title: string; description?: string; type: string; fileUrl?: string };
type RevisionData = { classKey: string | null; exams: RevisionExam[]; materials: RevisionMaterial[] };

const CLASS_LABEL: Record<string, string> = {
  CLASS_11: 'admin.revision.class11', CLASS_12: 'admin.revision.class12', DROPPER: 'admin.revision.dropper',
};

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
  const [viewing, setViewing] = useState<RevisionMaterial | null>(null);

  useEffect(() => {
    studentAPI.getRevision()
      .then((res: { data?: { data?: RevisionData } }) => setData(res.data?.data || { classKey: null, exams: [], materials: [] }))
      .catch(() => { toast.error(t('student.revision.loadFailed')); setData({ classKey: null, exams: [], materials: [] }); });
  }, []);

  if (!data) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-primary-600" aria-hidden /></div>;
  }

  const subtitle = data.classKey ? t('student.revision.subtitle', { className: t(CLASS_LABEL[data.classKey]) }) : t('student.revision.noClass');
  // Free revision tests reach every student, so the tabs show even without a class.
  const showTabs = Boolean(data.classKey) || data.exams.length > 0;
  const tabBtn = (key: 'tests' | 'materials', label: string, count: number) => (
    <button type="button" onClick={() => setTab(key)} aria-pressed={tab === key}
      className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${tab === key ? 'bg-white text-primary-700 shadow' : 'text-gray-500 hover:text-gray-700'}`}>
      {label} <span className="ml-1 text-xs text-gray-400">{count}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t('student.revision.title')} subtitle={subtitle} />
      {showTabs && (
        <>
          <div className="flex w-fit rounded-xl bg-gray-100 p-1">
            {tabBtn('tests', t('student.revision.tests'), data.exams.length)}
            {tabBtn('materials', t('student.revision.materials'), data.materials.length)}
          </div>

          {tab === 'tests' && (data.exams.length === 0 ? (
            <p className="py-12 text-center text-gray-500">{t('student.revision.noTests')}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.exams.map((exam) => {
                const done = exam.submissionStatus === 'SUBMITTED' || exam.submissionStatus === 'AUTO_SUBMITTED';
                return (
                  <div key={exam._id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5">
                    <span className="mb-2 w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">{t('admin.revision.badge')}</span>
                    <h3 className="font-bold text-gray-900">{exam.title}</h3>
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

          {tab === 'materials' && (data.materials.length === 0 ? (
            <p className="py-12 text-center text-gray-500">{t('student.revision.noMaterials')}</p>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
              {data.materials.map((m) => (
                <li key={m._id}>
                  <button type="button" onClick={() => setViewing(m)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                    {m.type === 'VIDEO' ? <PlayCircle className="shrink-0 text-primary-600" aria-hidden /> : <FileText className="shrink-0 text-red-500" aria-hidden />}
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-gray-900">{m.title}</span>
                      {m.description && <span className="block truncate text-xs text-gray-500">{m.description}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </>
      )}
      {!data.classKey && (
        <div className={`flex flex-col items-center gap-3 text-center text-gray-500 ${showTabs ? 'py-4' : 'py-12'}`}>
          <BookMarked className="h-10 w-10 text-gray-300" aria-hidden />
          <Button variant="outline" onClick={() => router.push('/student/profile')}>{t('student.revision.setClass')}</Button>
        </div>
      )}
      {viewing && <ResourceViewerModal resource={viewing} onClose={() => setViewing(null)} hideDownload={true} />}
    </div>
  );
}
