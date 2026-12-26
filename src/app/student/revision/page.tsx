"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BookMarked, CheckCircle, Loader2, Play } from 'lucide-react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Button } from '@/components/ui/Button.jsx';
import RevisionChapters, { type ChapterMaterial, type ChapterTest } from '@/components/revision/RevisionChapters';
import ResourceViewerModal from '@/components/ui/ResourceViewerModal.jsx';
import { studentAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';
import { NURSING_GOAL } from '@/lib/examGoals';
import { REVISION_CLASS_OPTIONS, STUDENT_CLASS_OPTIONS, toStudentClass } from '@/lib/revision';

type RevisionExam = ChapterTest & {
  settings?: { durationMinutes?: number; startTime?: string; endTime?: string };
  submissionStatus?: string; score?: number | null;
};
type RevisionData = { classKey: string | null; studentClass?: string; exams: RevisionExam[]; materials: ChapterMaterial[] };

const EMPTY: RevisionData = { classKey: null, exams: [], materials: [] };
// A test can be started while its window is open (or it has no window).
const isOpen = (exam: RevisionExam) => {
  const now = Date.now();
  const start = exam.settings?.startTime ? new Date(exam.settings.startTime).getTime() : NaN;
  const end = exam.settings?.endTime ? new Date(exam.settings.endTime).getTime() : NaN;
  return !(Number.isFinite(start) && now < start) && !(Number.isFinite(end) && now > end);
};

const isSubmitted = (exam: RevisionExam) => exam.submissionStatus === 'SUBMITTED' || exam.submissionStatus === 'AUTO_SUBMITTED';

/** Student Revision section: revision tests and materials for the student's class. */
export default function StudentRevisionPage() {
  const router = useRouter();
  const [data, setData] = useState<RevisionData | null>(null);
  const [pickingClass, setPickingClass] = useState(false);
  const [savingClass, setSavingClass] = useState(false);
  const [viewing, setViewing] = useState<ChapterMaterial | null>(null);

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
  const showPicker = !data.classKey || pickingClass;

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
      {data.materials.some((m) => m.locked) && (
        <p className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">{t('student.revision.lockedNotes')}</p>
      )}
      {data.classKey && items.length > 0 && (
        <RevisionChapters
          key={data.classKey}
          tests={data.exams}
          materials={data.materials}
          // A locked note needs a plan, so it leads to the courses instead.
          onOpenMaterial={(m) => (m.locked ? router.push('/student/batches') : setViewing(m))}
          isDone={isSubmitted}
          testNote={(exam) => isSubmitted(exam) && exam.score != null && (
            <p className="text-sm font-semibold text-primary-800">{t('student.revision.score', { score: exam.score, total: exam.totalMarks || 0 })}</p>
          )}
          testAction={(exam) => isSubmitted(exam) ? (
            <Button variant="outline" size="sm" icon={CheckCircle} onClick={() => router.push(`/student/exams/${exam._id}/analysis`)}>{t('student.revision.viewResult')}</Button>
          ) : isOpen(exam) ? (
            <Button variant="primary" size="sm" icon={Play} onClick={() => router.push(`/student/exams/${exam._id}/play`)}>
              {exam.submissionStatus === 'IN_PROGRESS' ? t('student.revision.resume') : t('student.revision.start')}
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>{t('student.revision.notOpen')}</Button>
          )}
        />
      )}
      {viewing && <ResourceViewerModal resource={viewing} onClose={() => setViewing(null)} hideDownload={true} />}
    </div>
  );
}
