"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Video,
  FileCheck,
  ChevronRight,
  Clock,
  Search,
  Compass,
  Layers,
  Globe,
  Sparkles,
  Pencil,
  Check,
  X,
  ArrowRight,
  Trophy,
  SlidersHorizontal
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { studentAPI } from '@/api/index.js';

import StudentPerformanceCard from '@/components/StudentPerformanceCard';
import { BannerCarousel } from '@/components/BannerCarousel';
import { courseColor } from '@/lib/courseColor';
import { t } from '@/lib/i18n';
import { toStudentClass } from '@/lib/revision';
import { EXAM_GOALS } from '@/lib/examGoals';

const CLASSES = [
  { id: "Class 9", label: "Class 9" },
  { id: "Class 10", label: "Class 10" },
  { id: "Class 11", label: "Class 11" },
  { id: "Class 12", label: "Class 12" },
  { id: "Dropper", label: "12th Pass / Dropper" }
];

const MEDIUMS = [
  { id: "Hinglish", label: "Hinglish (Mix)" },
  { id: "English", label: "English" },
  { id: "Hindi", label: "Hindi" }
];

const getLiveClassRoomCode = (liveClass: any) => {
  if (typeof liveClass?.roomCode === 'string' && liveClass.roomCode.trim()) {
    return liveClass.roomCode.trim().toUpperCase();
  }

  const primaryUrl = liveClass?.meetingLink || liveClass?.startUrl;
  if (!primaryUrl || !primaryUrl.includes('/class/')) return null;

  const roomCode = primaryUrl.split('/class/')[1]?.split(/[?#]/)[0];
  return roomCode ? roomCode.toUpperCase() : null;
};

const formatCountdown = (milliseconds: number) => {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`
    : `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

function MentorSessionCard({ sessions, currentTime }: { sessions: any[]; currentTime: number }) {
  const session = sessions[0];
  const startsAt = new Date(session?.startAt).getTime();
  const canJoin = Number.isFinite(startsAt) && currentTime >= startsAt;
  const countdown = Number.isFinite(startsAt) ? Math.max(0, startsAt - currentTime) : 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-card">
      <div className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 shrink-0 rounded-xl bg-secondary-100 text-secondary-700 flex items-center justify-center"><Video size={21} /></div>
          <div>
            <div className="flex items-center gap-2 flex-wrap"><span className="text-sm font-semibold text-secondary-700">Mentor connect</span><span className="px-2 py-0.5 rounded-full bg-gray-100 text-xs text-gray-600 font-semibold">{sessions.length} upcoming</span></div>
            <h2 className="mt-1 text-lg font-semibold text-ink">Learn directly from your mentor</h2>
            <p className="mt-1 text-sm text-gray-600">{canJoin ? 'Your mentor call is live. You can join now.' : `Join opens in ${formatCountdown(countdown)}.`}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={!canJoin}
          onClick={() => {
            const link = session?.meetingLink;
            if (link) window.open(link, '_blank', 'noopener,noreferrer');
            else toast.error('The mentor meeting link has not been added yet.');
          }}
          className="btn btn-primary min-h-11 shrink-0 disabled:bg-gray-100 disabled:text-gray-600 disabled:opacity-100"
        >
          {canJoin ? <>Join mentor call <ArrowRight size={16} /></> : <><Clock size={16} /> Starts in {formatCountdown(countdown)}</>}
        </button>
      </div>
      <div className="border-t border-gray-200 bg-gray-50 px-5 sm:px-6 py-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-600">
        {sessions.slice(0, 2).map((item: any) => <span key={item._id}><strong className="text-ink">{item.mentorId?.name || 'Mentor'}</strong>{' · '}{item.courseId?.name || item.batchId?.name || 'Your batch'}{' · '}{new Date(item.startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>)}
      </div>
    </section>
  );
}

export default function StudentDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [batches, setBatches] = useState([]);
  const [activeClasses, setActiveClasses] = useState([]);
  const [mentorSessions, setMentorSessions] = useState<any[]>([]);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [unenrolledCourses, setUnenrolledCourses] = useState<any[]>([]);
  const [urgentInstallment, setUrgentInstallment] = useState<any>(null);
  const [courseSearchQuery, setCourseSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Preference Switcher Modal State
  const [showPreferenceModal, setShowPreferenceModal] = useState(false);
  const [prefGoal, setPrefGoal] = useState('NEET');
  const [prefClass, setPrefClass] = useState('Class 11');
  const [prefMedium, setPrefMedium] = useState('Hinglish');
  const [savingPreferences, setSavingPreferences] = useState(false);

  // The layout refreshes the saved user from the server; show the fresh copy.
  useEffect(() => {
    const onUpdate = (e: Event) => setUser((e as CustomEvent).detail);
    window.addEventListener('prepzo:user-updated', onUpdate);
    return () => window.removeEventListener('prepzo:user-updated', onUpdate);
  }, []);

  useEffect(() => {
    let parsedUser: any = null;

    const stored = localStorage.getItem('user');
    if (stored) {
      parsedUser = JSON.parse(stored);
      setUser(parsedUser);
      if (parsedUser.metadata?.targetExam) setPrefGoal(parsedUser.metadata.targetExam);
      setPrefClass(toStudentClass(parsedUser.metadata?.studentClass) || 'Class 11');
      if (parsedUser.metadata?.medium) setPrefMedium(parsedUser.metadata.medium);
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        
        const enrolledCourseIds = new Set<string>();
        const enrolledCourseNames = new Set<string>();

        try {
          const batchesRes = await studentAPI.getMyBatches();
          const batchList = Array.isArray(batchesRes.data)
            ? batchesRes.data
            : (batchesRes.data?.data || []);

          if (batchList) {
            setBatches(batchList);
            for (const b of batchList) {
              const cId = typeof b.courseId === 'object' ? b.courseId?._id : b.courseId;
              if (cId) enrolledCourseIds.add(cId.toString());
              if (b._id) enrolledCourseIds.add(b._id.toString());
              if (b.id) enrolledCourseIds.add(b.id.toString());

              const cName = typeof b.courseId === 'object' ? b.courseId?.name : (b.courseName || b.name);
              if (cName) enrolledCourseNames.add(cName.toString().trim().toLowerCase());
            }
          }
        } catch (err) {
          console.error("Failed to fetch batches", err);
        }

        try {
          const uInstId = parsedUser?.instituteId || parsedUser?.institute?._id || '';
          const query = new URLSearchParams();
          if (uInstId) query.set('instituteId', uInstId);
          if (parsedUser?.metadata?.targetExam) {
            query.set('targetExam', parsedUser.metadata.targetExam);
            query.set('strictGoal', 'true');
          }
          const url = `/api/v1/public/courses${query.size ? `?${query}` : ''}`;
          const coursesRes = await fetch(url).then(r => r.json());
          if (coursesRes.success) {
            const seenIds = new Set<string>();
            const seenNames = new Set<string>();
            const available: any[] = [];

            for (const c of (coursesRes.data || [])) {
              const cId = c._id?.toString() || c.id?.toString();
              const cName = (c.name || '').toString().trim().toLowerCase();

              const isEnrolled = (cId && enrolledCourseIds.has(cId)) || (cName && enrolledCourseNames.has(cName));
              if (isEnrolled) continue;

              if ((cId && seenIds.has(cId)) || (cName && seenNames.has(cName))) continue;

              if (cId) seenIds.add(cId);
              if (cName) seenNames.add(cName);
              available.push(c);
            }

            setUnenrolledCourses(available);
          }
        } catch (err) {
          console.error("Failed to fetch public courses", err);
        }

        // Fetch live classes
        try {
          const liveClassesRes = await studentAPI.getLiveClasses();
          const ongoing = (liveClassesRes.data?.data || []).filter((c: any) => c.status === 'ONGOING');
          setActiveClasses(ongoing);
        } catch (err: any) {
          if (err?.response?.status === 403) {
            console.log("Live classes restricted for student's current plan.");
          } else {
            console.warn("Failed to fetch live classes:", err?.message || err);
          }
          setActiveClasses([]);
        }

        try {
          const mentorSessionsRes = await studentAPI.getMyMentorSessions();
          setMentorSessions(mentorSessionsRes.data?.data || []);
        } catch (err) {
          console.warn('Failed to fetch mentor sessions:', err);
          setMentorSessions([]);
        }

        // Fetch pending dues & installments
        try {
          const duesRes = await studentAPI.getMyDues();
          const duesList = duesRes.data?.data || [];
          const urgent = duesList
            .flatMap((d: any) => (d.installments || []).map((i: any) => ({
              ...i,
              courseName: d.courseId?.name,
              courseId: d.courseId?._id || d.courseId
            })))
            .filter((i: any) => i.status !== 'PAID')
            .sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];
          setUrgentInstallment(urgent || null);
        } catch (_) {}

      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPreferences(true);
    try {
      const token = localStorage.getItem('token');
      const updatedMetadata = {
        ...(user?.metadata || {}),
        targetExam: prefGoal,
        studentClass: prefClass,
        medium: prefMedium,
        isProfileIncomplete: false
      };

      await fetch('/api/v1/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ metadata: updatedMetadata })
      });

      const updatedUser = { ...user, metadata: updatedMetadata };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setShowPreferenceModal(false);
      toast.success("Learning goals updated successfully!");
    } catch {
      toast.error("Failed to update preferences");
    } finally {
      setSavingPreferences(false);
    }
  };

  const currentGoal = user?.metadata?.targetExam || 'NEET';
  const currentClass = user?.metadata?.studentClass || t('student.profile.classNotSet');
  const currentMedium = user?.metadata?.medium || 'Hinglish';

  const matchesCurrentGoal = (course: any) => {
    const courseGoals = Array.isArray(course.targetExams) ? course.targetExams : [];
    return course.targetExam === currentGoal || courseGoals.includes(currentGoal);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  const filteredCourses = unenrolledCourses.filter((course: any) => {
    // A student should only be offered courses explicitly configured for their goal.
    // Global / legacy courses are not upgrades until an admin targets them.
    if (!matchesCurrentGoal(course)) return false;

    // Search query match
    if (courseSearchQuery.trim()) {
      const q = courseSearchQuery.trim().toLowerCase();
      const matchesSearch =
        (course.name || '').toLowerCase().includes(q) ||
        (course.subtitle || '').toLowerCase().includes(q) ||
        (course.description || '').toLowerCase().includes(q) ||
        (course.tag || '').toLowerCase().includes(q) ||
        (course.targetExam || '').toLowerCase().includes(q) ||
        String(course.fee || '').includes(q);

      if (!matchesSearch) return false;
    }

    return true;
  });

  return (
    <div className="animate-fade-in max-w-7xl mx-auto space-y-6 pb-12">
      {/* Plain greeting and goal line, no hero band (DESIGN.md, portal pages). */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-[1.75rem] font-semibold leading-tight text-ink">
            Welcome back{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Active Goal: <span className="font-semibold text-ink">{currentGoal}</span> · {currentClass} · {currentMedium}
          </p>
          {(user?.metadata?.rollNo || user?.rollNo || user?.admissionNumber) && <p className="mt-0.5 text-sm text-gray-600">Roll number: {user.metadata?.rollNo || user.rollNo || user.admissionNumber}</p>}
        </div>
        <button
          onClick={() => setShowPreferenceModal(true)}
          className="btn btn-outline min-h-11 shrink-0 self-start bg-white sm:self-auto"
        >
          <Pencil size={14} /> Change Goal
        </button>
      </header>

      {/* ─── LIVE CLASS JOIN BANNER ───────────────────────────────────────────── */}
      {activeClasses.length > 0 && (() => {
        const liveClass: any = activeClasses[0];
        const schedule = liveClass.classScheduleId || {};
        const subject = schedule.subjectId?.name || 'Live Class';
        const batchName = [schedule.batchId?.name, schedule.batchId?.section ? `Section ${schedule.batchId.section}` : ''].filter(Boolean).join(' • ');
        const teacherName = liveClass.teacherId ? `${liveClass.teacherId.firstName || ''} ${liveClass.teacherId.lastName || ''}`.trim() : '';
        const link = liveClass.meetingLink || liveClass.startUrl;

        const handleJoin = () => {
          if (!link) {
            toast.error('Meeting link is not available yet.');
            return;
          }
          if (link.includes('/class/')) {
            const roomCode = link.split('/class/')[1]?.split(/[?#]/)[0];
            router.push(`/class/${roomCode}`);
          } else {
            window.open(link, '_blank', 'noopener,noreferrer');
          }
        };

        return (
          <section className="flex flex-col gap-5 rounded-2xl bg-primary p-5 sm:p-6 text-white md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-white/15 flex items-center justify-center">
                <Video size={24} />
              </div>

              <div className="min-w-0 space-y-1">
                <p className="text-sm">
                  <span className="font-semibold">Live class now</span> · Your assigned batch lecture
                </p>
                <h2 className="text-xl md:text-2xl font-semibold text-white">
                  {subject}
                </h2>
                <p className="text-sm flex items-center gap-2 flex-wrap">
                  {batchName && <span>{batchName}</span>}
                  {batchName && teacherName && <span>•</span>}
                  {teacherName && <span className="font-semibold">Instructor: {teacherName}</span>}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleJoin}
              className="btn min-h-11 shrink-0 bg-white px-6 text-primary-700 hover:bg-primary-50"
            >
              <span>Join Live Class</span>
              <ArrowRight size={18} />
            </button>
          </section>
        );
      })()}

      {/* Urgent Payment Due Alert Banner */}
      {urgentInstallment && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
              <Clock size={22} />
            </div>
            <div>
              <p className="text-sm text-gray-800">
                <span className="font-semibold text-amber-900">Fee Payment Reminder</span> · Installment #{urgentInstallment.installmentNumber} for {urgentInstallment.courseName || 'Course'}
              </p>
              <h3 className="text-base font-semibold text-ink mt-1">
                Amount Due: ₹{Number(urgentInstallment.amount || 0).toLocaleString()}
                <span className="text-sm font-medium text-gray-600 ml-2">
                  (Due by: {new Date(urgentInstallment.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
                </span>
              </h3>
              <p className="text-sm text-gray-600 mt-0.5">
                Complete payment to ensure uninterrupted batch classes and study material access.
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push(`/checkout/${urgentInstallment.courseId}`)}
            className="btn btn-primary min-h-11 shrink-0"
          >
            <span>Pay Installment Online</span>
            <ArrowRight size={14} />
          </button>
        </section>
      )}

      {/* Promotional Banners Carousel */}
      <BannerCarousel />

      {mentorSessions.length > 0 && (
        <MentorSessionCard sessions={mentorSessions} currentTime={currentTime} />
      )}

      {/* Student Performance Card */}
      <StudentPerformanceCard />

      {/* ─── Available & Recommended Courses Section ───────────────────────────── */}
      <div className="pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-ink">Targeted Courses & Batches</h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-700">
                {filteredCourses.length} Available
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-0.5">
              Personalized for your <span className="font-bold text-ink">{currentGoal}</span> target preparation.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search courses..."
              value={courseSearchQuery}
              onChange={(e) => setCourseSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-primary transition-all font-medium text-gray-800"
            />
          </div>
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse space-y-4">
                <div className="h-6 bg-gray-100 rounded w-2/3" />
                <div className="h-4 bg-gray-100 rounded w-1/3" />
                <div className="h-20 bg-gray-100 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200 p-8">
            <div className="w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-3 text-ink">
              <BookOpen size={26} />
            </div>
            <p className="font-bold text-ink text-base">No courses found</p>
            <p className="text-sm text-gray-600 mt-1">No upgrade course is configured for your current goal yet.</p>
            <button
              onClick={() => setShowPreferenceModal(true)}
              className="btn btn-primary min-h-11 mt-4"
            >
              Change Learning Goal
            </button>
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredCourses.map((plan: any) => {
              const planColor = courseColor(plan.color);
              // Same light ground and dark text of the course colour as the public CourseCard.
              const planInk = `color-mix(in srgb, ${planColor}, black 40%)`;
              const planTint = `color-mix(in srgb, ${planColor}, white 88%)`;
              const isGoalMatch = matchesCurrentGoal(plan);

              return (
                <motion.div
                  key={plan._id}
                  variants={itemVariants}
                  className="flex flex-col rounded-2xl overflow-hidden border bg-white shadow-card"
                  style={{ borderColor: plan.popular ? '#E5A00D' : '#e5e7eb' }}
                >
                  {/* Card Header */}
                  <div
                    className="px-5 pt-5 pb-4"
                    style={{ background: planTint, color: planInk }}
                  >
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      {isGoalMatch && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent text-ink flex items-center gap-1">
                          <Sparkles size={11} /> Goal Match
                        </span>
                      )}
                      {plan.targetExam && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white">
                          {plan.targetExam}
                        </span>
                      )}
                      {plan.targetClass && plan.targetClass !== 'ALL' && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white">
                          {plan.targetClass}
                        </span>
                      )}
                      {plan.badge && (
                        <span className="ml-auto text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent text-ink">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg leading-snug mb-1 line-clamp-2" style={{ color: planInk }}>{plan.name}</h3>
                    <p className="text-sm line-clamp-1">{plan.subtitle || plan.description || 'Complete structured course package.'}</p>
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 flex flex-col p-5">
                    <div className="mb-5">
                      <p className="text-sm font-semibold mb-3 flex items-center gap-1.5 text-gray-600">
                        <FileCheck className="w-3.5 h-3.5 text-ink" /> What&apos;s Included
                      </p>
                      <ul className="space-y-2">
                        {(plan.features || ["Live Interactive Classes", "Chapterwise DPPs & Video Solutions", "Computer-based Test Series", "NCERT Modules"]).slice(0, 4).map((f: string, fi: number) => (
                          <li key={fi} className="flex items-start gap-2.5 text-sm text-gray-700">
                            <span className="mt-0.5 w-4 h-4 flex-shrink-0 rounded-full flex items-center justify-center bg-emerald-100 text-emerald-700">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                            <span className="leading-snug font-medium">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Enroll Button */}
                    <div className="mt-auto pt-4">
                      <button
                        onClick={() => router.push(`/student/course/${plan._id}`)}
                        className="btn btn-primary min-h-11 w-full"
                      >
                        View Course & Enroll <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Fee Footer */}
                  <div className="px-5 py-3.5 flex items-center justify-between border-t border-gray-200">
                    <span className="text-sm text-gray-600">Course Fee</span>
                    <div className="flex items-center gap-2">
                      {plan.actualFee && (
                        <span className="text-sm line-through text-gray-500">₹{plan.actualFee?.toLocaleString()}</span>
                      )}
                      <span className="text-xl font-semibold text-ink">₹{plan.fee?.toLocaleString() || 'Free'}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* ─── Preference Switcher Dialog ("Provide Details / Change Goal") ───────── */}
      <AnimatePresence>
        {showPreferenceModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-full overflow-y-auto border border-gray-200"
            >
              <div className="p-5 sm:p-6 border-b border-gray-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-ink">Update Learning Goal</h3>
                </div>
                <button
                  onClick={() => setShowPreferenceModal(false)}
                  className="w-10 h-10 shrink-0 rounded-lg hover:bg-gray-100 text-gray-600 flex items-center justify-center transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSavePreferences} className="p-6 space-y-5">
                {/* 1. Target Exam */}
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2 flex items-center gap-1.5">
                    <Compass size={14} className="text-accent-700" /> 1. Target Exam
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {EXAM_GOALS.map(goal => {
                      const isSelected = prefGoal === goal.id;
                      return (
                        <button
                          key={goal.id}
                          type="button"
                          onClick={() => setPrefGoal(goal.id)}
                          className={`min-h-11 p-2.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-primary bg-primary-50 shadow-sm'
                              : 'border-gray-200 bg-white hover:border-gray-300 text-gray-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-xs text-ink">{t(goal.title)}</p>
                            {isSelected && <Check size={14} className="text-ink" />}
                          </div>
                          <p className="text-xs text-gray-500 truncate">{t(goal.tagline)}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Target Class */}
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2 flex items-center gap-1.5">
                    <Layers size={14} className="text-accent-700" /> 2. Class / Grade
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CLASSES.map(cls => {
                      const isSelected = prefClass === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => setPrefClass(cls.id)}
                          className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors border ${
                            isSelected
                              ? 'bg-primary text-white border-primary'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-transparent'
                          }`}
                        >
                          {cls.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Medium */}
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2 flex items-center gap-1.5">
                    <Globe size={14} className="text-accent-700" /> 3. Preferred Language
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MEDIUMS.map(med => {
                      const isSelected = prefMedium === med.id;
                      return (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => setPrefMedium(med.id)}
                          className={`min-h-10 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors border ${
                            isSelected
                              ? 'bg-primary text-white border-primary'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-transparent'
                          }`}
                        >
                          {isSelected ? `✓ ${med.label}` : med.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={savingPreferences}
                  className="btn btn-primary min-h-11 w-full mt-4"
                >
                  {savingPreferences ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Save & Apply Preferences</span>
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
