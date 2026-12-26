"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button.jsx';
import RevisionLearning, { type RevisionData } from '@/components/revision/RevisionLearning';
import { studentAPI } from '@/api/index.js';
import { NURSING_GOAL } from '@/lib/examGoals';
import { t } from '@/lib/i18n';

/**
 * Notes and tests of the nursing course, for an enrolled student. They are the
 * Revision items of the nursing goal, so a buyer with another goal is asked to
 * switch first: the server gives nursing items to nursing students only.
 */
export default function NursingCourseContent() {
  const router = useRouter();
  const [data, setData] = useState<RevisionData | null>(null);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');
  const [switching, setSwitching] = useState(false);

  const load = () => studentAPI.getRevision()
    .then((res: { data?: { data?: RevisionData } }) => { setData(res.data?.data || null); setState('ready'); })
    .catch(() => setState('failed'));
  useEffect(() => { load(); }, []);

  const switchGoal = async () => {
    setSwitching(true);
    try {
      await studentAPI.updateMe({ metadata: { targetExam: NURSING_GOAL } });
      try {
        const cached = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...cached, metadata: { ...(cached.metadata || {}), targetExam: NURSING_GOAL } }));
      } catch { /* the cache is only a convenience */ }
      await load();
    } catch {
      toast.error(t('course.nursing.switchFailed'));
    } finally {
      setSwitching(false);
    }
  };

  if (state === 'loading') return <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-primary-600" aria-hidden /></div>;
  if (state === 'failed') {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center text-gray-700">
        <p>{t('student.revision.loadFailed')}</p>
        <Button variant="outline" size="sm" onClick={() => { setState('loading'); load(); }}>{t('course.nursing.retry')}</Button>
      </div>
    );
  }
  if (data?.classKey !== NURSING_GOAL) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center text-gray-700">
        <p>{t('course.nursing.otherGoal')}</p>
        <Button variant="primary" size="sm" disabled={switching} onClick={switchGoal}>{t('course.nursing.switchGoal')}</Button>
      </div>
    );
  }
  return <RevisionLearning exams={data.exams} materials={data.materials} onLocked={() => router.push('/student/batches')} />;
}
