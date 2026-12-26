"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button.jsx';
import ResourceViewerModal from '@/components/ui/ResourceViewerModal.jsx';
import RevisionChapters, { type ChapterMaterial, type ChapterTest } from '@/components/revision/RevisionChapters';
import { t } from '@/lib/i18n';

export type RevisionExam = ChapterTest & {
  settings?: { durationMinutes?: number; startTime?: string; endTime?: string };
  submissionStatus?: string; score?: number | null;
};
export type RevisionData = { classKey: string | null; studentClass?: string; exams: RevisionExam[]; materials: ChapterMaterial[] };

export const EMPTY_REVISION: RevisionData = { classKey: null, exams: [], materials: [] };

// A test can be started while its window is open (or it has no window).
const isOpen = (exam: RevisionExam) => {
  const now = Date.now();
  const start = exam.settings?.startTime ? new Date(exam.settings.startTime).getTime() : NaN;
  const end = exam.settings?.endTime ? new Date(exam.settings.endTime).getTime() : NaN;
  return !(Number.isFinite(start) && now < start) && !(Number.isFinite(end) && now > end);
};

const isSubmitted = (exam: RevisionExam) => exam.submissionStatus === 'SUBMITTED' || exam.submissionStatus === 'AUTO_SUBMITTED';

type Props = {
  exams: RevisionExam[];
  materials: ChapterMaterial[];
  /** Called when a student opens a note that needs a plan. */
  onLocked: () => void;
};

/** Chapters a student can study: opens notes, starts tests and shows results. Used by Revision and by the course page. */
export default function RevisionLearning({ exams, materials, onLocked }: Props) {
  const router = useRouter();
  const [viewing, setViewing] = useState<ChapterMaterial | null>(null);

  return (
    <>
      <RevisionChapters
        tests={exams}
        materials={materials}
        onOpenMaterial={(m) => (m.locked ? onLocked() : setViewing(m))}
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
      {viewing && <ResourceViewerModal resource={viewing} onClose={() => setViewing(null)} hideDownload={true} />}
    </>
  );
}
