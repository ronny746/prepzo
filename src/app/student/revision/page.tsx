"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { BookMarked, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Button } from '@/components/ui/Button.jsx';
import RevisionLearning, { EMPTY_REVISION, type RevisionData } from '@/components/revision/RevisionLearning';
import { studentAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';
import { NURSING_GOAL } from '@/lib/examGoals';
import { REVISION_CLASS_OPTIONS, STUDENT_CLASS_OPTIONS, toStudentClass } from '@/lib/revision';

/** Student Revision section: revision tests and materials for the student's class. */
export default function StudentRevisionPage() {
  const router = useRouter();
  const [data, setData] = useState<RevisionData | null>(null);
  const [pickingClass, setPickingClass] = useState(false);
  const [savingClass, setSavingClass] = useState(false);

  useEffect(() => {
    studentAPI.getRevision()
      .then((res: { data?: { data?: RevisionData } }) => setData(res.data?.data || EMPTY_REVISION))
      .catch(() => { toast.error(t('student.revision.loadFailed')); setData(EMPTY_REVISION); });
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
      setData(res.data?.data || EMPTY_REVISION);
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
        <RevisionLearning key={data.classKey} exams={data.exams} materials={data.materials} onLocked={() => router.push('/student/batches')} />
      )}
    </div>
  );
}
