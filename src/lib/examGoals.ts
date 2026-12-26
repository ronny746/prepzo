/** Exam goals a student can pick, shared by sign-up, dashboard, profile and the admin course forms. */
import { BookOpen, Building2, GraduationCap, HeartPulse, Stethoscope, Zap, type LucideIcon } from 'lucide-react';

/** Goal whose content does not depend on the student's class (see contentKeyFor on the server). */
export const NURSING_GOAL = 'NURSING';

type ExamGoal = { id: string; title: string; tagline: string; icon: LucideIcon };

/** `id` is what is saved in metadata.targetExam; `title` and `tagline` are locale keys. */
export const EXAM_GOALS: ExamGoal[] = [
  { id: 'NEET', title: 'common.goals.neet.title', tagline: 'common.goals.neet.tagline', icon: Stethoscope },
  { id: 'IIT-JEE', title: 'common.goals.jee.title', tagline: 'common.goals.jee.tagline', icon: Zap },
  { id: NURSING_GOAL, title: 'common.goals.nursing.title', tagline: 'common.goals.nursing.tagline', icon: HeartPulse },
  { id: 'BOARDS-11-12', title: 'common.goals.boards.title', tagline: 'common.goals.boards.tagline', icon: GraduationCap },
  { id: 'FOUNDATION-9-10', title: 'common.goals.foundation.title', tagline: 'common.goals.foundation.tagline', icon: BookOpen },
  { id: 'CUET-GOVT', title: 'common.goals.cuet.title', tagline: 'common.goals.cuet.tagline', icon: Building2 },
];
