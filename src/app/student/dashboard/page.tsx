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

const EXAM_GOALS = [
  { id: "NEET", title: "NEET UG", tagline: "Medical Entrance" },
  { id: "IIT-JEE", title: "IIT JEE", tagline: "Engineering (Mains & Adv)" },
  { id: "BOARDS-11-12", title: "Class 11 & 12", tagline: "Boards Prep" },
  { id: "FOUNDATION-9-10", title: "Class 9 & 10", tagline: "Foundation & Olympiad" },
  { id: "CUET-GOVT", title: "CUET & Govt", tagline: "Central Univ & Aptitude" }
];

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
    <section className="mt-5 rounded-3xl overflow-hidden border border-violet-200 bg-gradient-to-br from-violet-950 via-indigo-950 to-[#025036] shadow-lg shadow-violet-950/15">
      <div className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 shrink-0 rounded-2xl bg-amber-300 text-[#025036] flex items-center justify-center shadow-sm"><Video size={21} /></div>
          <div>
            <div className="flex items-center gap-2 flex-wrap"><span className="text-[10px] font-black tracking-[0.14em] uppercase text-amber-300">Mentor connect</span><span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] text-white/80 font-bold">{sessions.length} upcoming</span></div>
            <h2 className="mt-1 text-lg sm:text-xl font-black text-white">Learn directly from your mentor</h2>
            <p className="mt-1 text-xs sm:text-sm text-indigo-100/80">{canJoin ? 'Your mentor call is live. You can join now.' : `Join opens in ${formatCountdown(countdown)}.`}</p>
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
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-3 text-xs font-black text-[#025036] shadow-md transition-transform enabled:hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/60 disabled:shadow-none"
        >
          {canJoin ? <>Join mentor call <ArrowRight size={16} /></> : <><Clock size={16} /> Starts in {formatCountdown(countdown)}</>}
        </button>
      </div>
      <div className="border-t border-white/10 bg-black/15 px-5 sm:px-6 py-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-indigo-100">
        {sessions.slice(0, 2).map((item: any) => <span key={item._id}><strong className="text-white">{item.mentorId?.name || 'Mentor'}</strong>{' · '}{item.courseId?.name || item.batchId?.name || 'Your batch'}{' · '}{new Date(item.startAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>)}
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
    <div className="animate-fade-in max-w-7xl mx-auto space-y-8 pb-12">
      {/* ─── Hero / Header with Goal Preferences Pill ─────────────────────────── */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#025036] via-[#121C3B] to-[#025036] p-6 md:p-8 text-white shadow-xl border border-white/10">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4">
          <BookOpen size={200} />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A00D]/20 text-[#E5A00D] text-xs font-bold uppercase tracking-wider mb-2 border border-[#E5A00D]/30">
              <Sparkles size={13} /> Student Portal
            </div>
            <h1 className="text-2xl md:text-4xl font-bold font-display tracking-tight text-white mb-2">
              Welcome back{user?.firstName ? `, ${user.firstName}` : ''}! 👋
            </h1>
            <p className="text-gray-300 text-xs sm:text-sm max-w-xl">
              Track your syllabus, attend live sessions, practice DPPs, and achieve your top exam rank.
            </p>
            {(user?.metadata?.rollNo || user?.rollNo || user?.admissionNumber) && <p className="mt-3 text-xs font-semibold text-[#F4D68A]">Roll number: {user.metadata?.rollNo || user.rollNo || user.admissionNumber}</p>}
          </div>

          {/* Active Learning Goal Pill */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 flex-shrink-0">
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-[#E5A00D]">Active Goal</p>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-white">{currentGoal}</span>
                <span className="text-xs font-bold text-white/60">• {currentClass}</span>
                <span className="text-xs font-bold text-[#E5A00D]">• {currentMedium}</span>
              </div>
            </div>
            <button
              onClick={() => setShowPreferenceModal(true)}
              className="px-3.5 py-2 rounded-xl bg-white text-[#025036] font-bold text-xs hover:bg-[#E5A00D] hover:text-white transition-all shadow-sm flex items-center gap-1.5"
            >
              <Pencil size={13} /> Change Goal
            </button>
          </div>
        </div>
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
          <section className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 p-6 shadow-2xl shadow-emerald-950/40">
            {/* Glowing Accent Orbs */}
            <div className="absolute -top-10 -right-10 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 shrink-0 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
                  <Video size={28} />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-black uppercase tracking-wider border border-emerald-500/30">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      LIVE CLASS NOW
                    </span>
                    <span className="text-xs text-slate-400 font-medium">Your assigned batch lecture</span>
                  </div>

                  <h2 className="text-xl md:text-2xl font-black text-white font-display">
                    {subject}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 flex items-center gap-2 flex-wrap">
                    {batchName && <span>{batchName}</span>}
                    {batchName && teacherName && <span>•</span>}
                    {teacherName && <span className="font-semibold text-emerald-200">Instructor: {teacherName}</span>}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleJoin}
                className="shrink-0 px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition-all duration-200 shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>Join Live Class</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
        );
      })()}

      {/* Urgent Payment Due Alert Banner */}
      {urgentInstallment && (
        <section className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50/80 p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0 shadow-md shadow-amber-500/20">
              <Clock size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                  Fee Payment Reminder
                </span>
                <span className="text-xs font-bold text-gray-800">
                  Installment #{urgentInstallment.installmentNumber} for {urgentInstallment.courseName || 'Course'}
                </span>
              </div>
              <h3 className="text-base font-black text-gray-900 mt-1">
                Amount Due: ₹{Number(urgentInstallment.amount || 0).toLocaleString()}
                <span className="text-xs font-medium text-gray-500 ml-2">
                  (Due by: {new Date(urgentInstallment.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})
                </span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Complete payment to ensure uninterrupted batch classes and study material access.
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push(`/checkout/${urgentInstallment.courseId}`)}
            className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-black shadow-md transition-all flex items-center gap-1.5 shrink-0"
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
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-[#025036]">Targeted Courses & Batches</h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E5A00D]/20 text-[#9A6E1C] border border-[#E5A00D]/30">
                {filteredCourses.length} Available
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Personalized for your <span className="font-bold text-[#025036]">{currentGoal}</span> target preparation.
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
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border-2 border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#025036] transition-all font-medium text-gray-800"
            />
          </div>
        </div>

        {/* Courses Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl p-6 border border-gray-100 animate-pulse space-y-4">
                <div className="h-6 bg-gray-100 rounded w-2/3" />
                <div className="h-4 bg-gray-100 rounded w-1/3" />
                <div className="h-20 bg-gray-100 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-200 p-8">
            <div className="w-14 h-14 rounded-2xl bg-[#025036]/5 flex items-center justify-center mx-auto mb-3 text-[#025036]">
              <BookOpen size={26} />
            </div>
            <p className="font-bold text-[#025036] text-base">No courses found</p>
            <p className="text-xs text-gray-400 mt-1">No upgrade course is configured for your current goal yet.</p>
            <button
              onClick={() => setShowPreferenceModal(true)}
              className="mt-4 px-4 py-2 rounded-xl bg-[#025036] text-white text-xs font-bold hover:bg-[#E5A00D] transition-all"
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
              const isGoalMatch = matchesCurrentGoal(plan);

              return (
                <motion.div
                  key={plan._id}
                  variants={itemVariants}
                  whileHover={{ y: -6 }}
                  className="flex flex-col rounded-3xl overflow-hidden border-2 bg-white transition-all duration-300 shadow-sm hover:shadow-xl hover:border-[#025036]"
                  style={{ borderColor: plan.popular ? '#E5A00D' : '#e5e7eb' }}
                >
                  {/* Card Header */}
                  <div
                    className="px-6 pt-6 pb-5 text-white relative"
                    style={{ background: `linear-gradient(145deg, ${planColor} 0%, ${planColor}dd 100%)` }}
                  >
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      {isGoalMatch && (
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#E5A00D] text-[#025036] flex items-center gap-1 shadow-sm">
                          <Sparkles size={11} /> Goal Match
                        </span>
                      )}
                      {plan.targetExam && (
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 uppercase tracking-wider">
                          {plan.targetExam}
                        </span>
                      )}
                      {plan.targetClass && plan.targetClass !== 'ALL' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 border border-white/25">
                          {plan.targetClass}
                        </span>
                      )}
                      {plan.badge && (
                        <span className="ml-auto text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#E5A00D] text-[#025036]">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-white font-black text-xl leading-tight mb-1 line-clamp-2">{plan.name}</h3>
                    <p className="text-white/80 text-xs line-clamp-1">{plan.subtitle || plan.description || 'Complete structured course package.'}</p>
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 flex flex-col p-6">
                    <div className="mb-5">
                      <p className="text-[10px] font-black uppercase tracking-widest mb-3 flex items-center gap-1.5 text-gray-500">
                        <FileCheck className="w-3.5 h-3.5 text-[#025036]" /> What&apos;s Included
                      </p>
                      <ul className="space-y-2">
                        {(plan.features || ["Live Interactive Classes", "Chapterwise DPPs & Video Solutions", "Computer-based Test Series", "NCERT Modules"]).slice(0, 4).map((f: string, fi: number) => (
                          <li key={fi} className="flex items-start gap-2.5 text-xs text-gray-700">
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
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-black text-xs sm:text-sm text-white transition-all shadow-md hover:opacity-95 active:scale-[0.98]"
                        style={{ background: `linear-gradient(135deg, #025036 0%, #1A2752 60%, #E5A00D 100%)` }}
                      >
                        View Course & Enroll <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Fee Footer */}
                  <div className="px-6 py-3.5 flex items-center justify-between border-t border-gray-100 bg-gray-50/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Course Fee</span>
                    <div className="flex items-center gap-2">
                      {plan.actualFee && (
                        <span className="text-xs font-bold line-through text-gray-400">₹{plan.actualFee?.toLocaleString()}</span>
                      )}
                      <span className="text-xl font-black text-[#025036]">₹{plan.fee?.toLocaleString() || 'Free'}</span>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#025036]/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100"
            >
              <div className="p-6 border-b border-gray-100 bg-[#025036] text-white flex items-center justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E5A00D]/20 text-[#E5A00D] text-[10px] font-bold uppercase tracking-wider mb-1">
                    <Sparkles size={11} /> Profile Details
                  </div>
                  <h3 className="text-lg font-black">Update Learning Goal</h3>
                </div>
                <button
                  onClick={() => setShowPreferenceModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSavePreferences} className="p-6 space-y-5">
                {/* 1. Target Exam */}
                <div>
                  <label className="block text-[11px] font-bold text-[#025036] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Compass size={14} className="text-[#E5A00D]" /> 1. Target Exam
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {EXAM_GOALS.map(goal => {
                      const isSelected = prefGoal === goal.id;
                      return (
                        <button
                          key={goal.id}
                          type="button"
                          onClick={() => setPrefGoal(goal.id)}
                          className={`p-2.5 rounded-xl border-2 text-left transition-all ${
                            isSelected
                              ? 'border-[#025036] bg-[#025036]/5 shadow-sm'
                              : 'border-gray-200 bg-white hover:border-gray-300 text-gray-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-xs text-[#025036]">{goal.title}</p>
                            {isSelected && <Check size={14} className="text-[#025036]" />}
                          </div>
                          <p className="text-[10px] text-gray-500 truncate">{goal.tagline}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Target Class */}
                <div>
                  <label className="block text-[11px] font-bold text-[#025036] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Layers size={14} className="text-[#E5A00D]" /> 2. Class / Grade
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {CLASSES.map(cls => {
                      const isSelected = prefClass === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => setPrefClass(cls.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                            isSelected
                              ? 'bg-[#025036] text-white border-[#E5A00D] shadow-sm'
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
                  <label className="block text-[11px] font-bold text-[#025036] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Globe size={14} className="text-[#E5A00D]" /> 3. Preferred Language
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MEDIUMS.map(med => {
                      const isSelected = prefMedium === med.id;
                      return (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => setPrefMedium(med.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                            isSelected
                              ? 'bg-[#025036] text-[#E5A00D] border-[#E5A00D] shadow-sm ring-2 ring-[#E5A00D]/20'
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
                  className="w-full py-3.5 rounded-xl font-bold text-white text-xs sm:text-sm transition-all shadow-md hover:opacity-95 active:scale-[0.99] flex items-center justify-center gap-2 mt-4"
                  style={{ background: 'linear-gradient(135deg, #025036 0%, #1A2752 50%, #E5A00D 100%)' }}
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
