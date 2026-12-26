"use client";

import { useState, useEffect } from "react";
import { NURSING_GOAL } from '@/lib/examGoals';
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Users, 
  LayoutList, 
  BookOpen, 
  Video, 
  PenTool, 
  FileCheck, 
  Star, 
  ChevronRight, 
  
  Compass, 
  Search, 
  Sparkles, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  SlidersHorizontal 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { studentAPI } from "@/api/index.js";
import { courseColor } from '@/lib/courseColor';
import { courseClassLabel } from '@/lib/courseClass';

/** Light ground and dark text of a course's own colour, as on the public CourseCard. */
const courseTint = (color?: string) => ({
  ink: `color-mix(in srgb, ${courseColor(color)}, black 40%)`,
  tint: `color-mix(in srgb, ${courseColor(color)}, white 88%)`,
});

export default function MyBatchesPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [batches, setBatches] = useState<any[]>([]);
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(true);

  // Filter & Search States
  const [activeTab, setActiveTab] = useState<'ENROLLED' | 'EXPLORE'>('ENROLLED');
  const [selectedGoalFilter, setSelectedGoalFilter] = useState<string>('RECOMMENDED');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        const u = JSON.parse(stored);
        setUser(u);
      } catch (e) {}
    }
  }, []);

  // Fetch Enrolled Batches
  useEffect(() => {
    const fetchBatches = async () => {
      try {
        const res = await studentAPI.getMyBatches();
        if (res.data?.success) {
          setBatches(res.data.data || []);
        } else {
          toast.error(res.data?.message || "Failed to load batches");
        }
      } catch (err) {
        toast.error("Network error fetching batches");
      } finally {
        setLoading(false);
      }
    };
    fetchBatches();
  }, []);

  // Fetch Public Available Courses for Explore
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoadingCourses(true);
        const stored = localStorage.getItem('user');
        const parsedUser = stored ? JSON.parse(stored) : null;
        const query = new URLSearchParams();
        const instituteId = parsedUser?.instituteId || parsedUser?.institute?._id;
        if (instituteId) query.set('instituteId', instituteId);
        if (parsedUser?.metadata?.targetExam) {
          query.set('targetExam', parsedUser.metadata.targetExam);
          query.set('strictGoal', 'true');
        }
        const res = await fetch(`/api/v1/public/courses${query.size ? `?${query}` : ''}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setAvailableCourses(data.data);
        }
      } catch (err) {
        console.error("Failed to load available courses", err);
      } finally {
        setLoadingCourses(false);
      }
    };
    fetchCourses();
  }, []);

  // Enrolled course IDs set for quick lookup
  const enrolledCourseIds = new Set<string>();
  const enrolledCourseNames = new Set<string>();
  batches.forEach((b: any) => {
    const cId = typeof b.courseId === 'object' ? b.courseId?._id : b.courseId;
    if (cId) enrolledCourseIds.add(cId.toString());
    if (b._id) enrolledCourseIds.add(b._id.toString());
    const courseName = typeof b.courseId === 'object' ? b.courseId?.name : (b.courseName || b.name);
    if (courseName) enrolledCourseNames.add(courseName.toString().trim().toLowerCase());
  });

  const studentGoal = user?.metadata?.targetExam || 'NEET';
  const studentClass = user?.metadata?.studentClass || 'Class 11';
  const matchesStudentGoal = (course: any) => {
    const courseGoals = Array.isArray(course.targetExams) ? course.targetExams : [];
    return course.targetExam === studentGoal || courseGoals.includes(studentGoal);
  };

  // Filter Available Courses
  const filteredAvailableCourses = availableCourses.filter((course: any) => {
    const courseId = (course._id || course.id)?.toString();
    const courseName = (course.name || '').toString().trim().toLowerCase();
    if ((courseId && enrolledCourseIds.has(courseId)) || (courseName && enrolledCourseNames.has(courseName))) return false;
    if (!matchesStudentGoal(course)) return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (course.name || '').toLowerCase().includes(q);
      const matchSub = (course.subtitle || '').toLowerCase().includes(q);
      const matchExam = (course.targetExam || '').toLowerCase().includes(q);
      if (!matchName && !matchSub && !matchExam) return false;
    }

    // Optional class narrowing never expands beyond the student's goal.
    if (selectedGoalFilter === 'CLASS') {
      return !course.targetClass || course.targetClass === studentClass || course.targetClass === 'ALL';
    }
    return true;
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="animate-fade-in max-w-7xl mx-auto space-y-6 pb-16">
      
      {/* Page Header: plain title block, counts kept as one line of text. */}
      <header className="space-y-1">
        <h1 className="text-2xl md:text-[1.75rem] font-semibold leading-tight text-ink">
          My Courses & Batch Explorer
        </h1>
        <p className="text-sm text-gray-600">
          Target: <strong className="font-semibold text-ink">{studentGoal}</strong> • {studentClass}
        </p>
        <p className="text-sm text-gray-600">
          Enrolled Batches: <strong className="font-semibold text-ink">{batches.length}</strong> · Available Batches: <strong className="font-semibold text-ink">{availableCourses.length}</strong>
        </p>
      </header>

      {/* Main Mode Navigation Tabs (Enrolled vs Explore) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex flex-wrap items-center gap-2 bg-gray-100 p-1.5 rounded-2xl w-fit max-w-full">
          <button
            onClick={() => setActiveTab('ENROLLED')}
            className={`flex min-h-10 items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'ENROLLED'
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <LayoutList size={16} className={activeTab === 'ENROLLED' ? 'text-primary-700' : ''} />
            <span>My Enrolled Courses ({batches.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('EXPLORE')}
            className={`flex min-h-10 items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'EXPLORE'
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Compass size={16} className={activeTab === 'EXPLORE' ? 'text-primary-700' : ''} />
            <span>Explore goal-based batches</span>
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
          </button>
        </div>

        {activeTab === 'EXPLORE' && (
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search batches, exams, subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-medium focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all"
            />
          </div>
        )}
      </div>

      {/* SECTION 1: MY ENROLLED COURSES TAB */}
      {activeTab === 'ENROLLED' && (
        <div className="space-y-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-72 bg-gray-100 rounded-2xl animate-pulse border border-gray-200"></div>
              ))}
            </div>
          ) : batches.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300 p-8 space-y-4">
              <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto text-accent-700">
                <LayoutList size={32} />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">No Enrolled Courses Yet</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                  You are currently not enrolled in any academic batches. Explore our top recommended batches tailored for <strong>{studentGoal}</strong>.
                </p>
              </div>
              <button 
                onClick={() => setActiveTab('EXPLORE')} 
                className="btn btn-primary min-h-11 whitespace-normal"
              >
                Explore {studentGoal} Batches Now
              </button>
            </div>
          ) : (
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {batches.map((batch: any, idx: number) => {
                const course = batch.courseId || {};
                const access = course.access || { studyMaterials: true, liveClasses: true, dpps: true, testSeries: true };
                // Nursing notes and tests are listed inside the course itself.
                const isNursing = course.targetExam === NURSING_GOAL;
                const isEnded = course.endDate && new Date(course.endDate) < new Date();
                const courseId = course._id || batch.courseId?._id || batch.courseId || batch._id;
                const { ink, tint } = courseTint(course.color);

                return (
                  <motion.div 
                    key={batch._id} 
                    variants={itemVariants} 
                    className="flex flex-col bg-white rounded-2xl shadow-card border border-gray-200 overflow-hidden"
                  >
                    {/* Header Banner */}
                    <div className="p-5 relative flex flex-col justify-between space-y-3" style={{ background: tint, color: ink }}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {course.targetExam && (
                            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              {course.targetExam}
                            </span>
                          )}
                          {courseClassLabel(course) && (
                            <span className="bg-white px-2.5 py-0.5 rounded-full text-xs font-medium">
                              {courseClassLabel(course)}
                            </span>
                          )}
                        </div>

                        <div className="bg-white px-2.5 py-0.5 rounded-full text-xs font-medium text-ink flex items-center gap-1">
                          {isEnded ? (
                            <><span className="w-2 h-2 rounded-full bg-red-500"></span> Concluded</>
                          ) : (
                            <><span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span> Active</>
                          )}
                        </div>
                      </div>

                      <h3 className="text-lg font-semibold leading-snug line-clamp-2" style={{ color: ink }}>
                        {course.name || batch.name}
                      </h3>
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <p className="text-xs font-bold text-gray-500 mb-0.5">Assigned Batch</p>
                            <p className="text-gray-900 font-bold text-sm flex items-center gap-2">
                              {batch.name} {batch.section && <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-bold">Sec {batch.section}</span>}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-bold text-gray-500 mb-0.5">Classmates</p>
                            <p className="text-gray-800 font-bold text-xs flex items-center justify-end gap-1">
                              <Users size={14} className="text-primary" /> {batch.students?.length || 1} Enrolled
                            </p>
                          </div>
                        </div>

                        {/* Quick Action Grid */}
                        <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-gray-100">
                          {access.liveClasses && (
                            <button onClick={() => router.push('/student/live-classes')} className="flex items-center gap-2.5 min-h-11 p-2.5 rounded-xl bg-gray-50 hover:bg-primary-50 text-gray-700 hover:text-primary transition-all border border-gray-200/70 font-semibold">
                              <Video size={15} className="text-primary shrink-0" />
                              <span className="text-xs font-bold">Live Classes</span>
                            </button>
                          )}

                          {access.studyMaterials && (
                            <button onClick={() => router.push(isNursing ? `/student/course/${courseId}?tab=classroom` : '/student/study-materials')} className="flex items-center gap-2.5 min-h-11 p-2.5 rounded-xl bg-gray-50 hover:bg-primary-50 text-gray-700 hover:text-primary transition-all border border-gray-200/70 font-semibold">
                              <BookOpen size={15} className="text-primary shrink-0" />
                              <span className="text-xs font-bold">Materials</span>
                            </button>
                          )}
                          
                          {access.dpps && (
                            <button onClick={() => router.push('/student/dpp')} className="flex items-center gap-2.5 min-h-11 p-2.5 rounded-xl bg-gray-50 hover:bg-primary-50 text-gray-700 hover:text-primary transition-all border border-gray-200/70 font-semibold">
                              <PenTool size={15} className="text-primary shrink-0" />
                              <span className="text-xs font-bold">Daily DPPs</span>
                            </button>
                          )}
                          
                          {access.testSeries && (
                            <button onClick={() => router.push(isNursing ? `/student/course/${courseId}?tab=classroom` : '/student/exams')} className="flex items-center gap-2.5 min-h-11 p-2.5 rounded-xl bg-gray-50 hover:bg-primary-50 text-gray-700 hover:text-primary transition-all border border-gray-200/70 font-semibold">
                              <FileCheck size={15} className="text-primary shrink-0" />
                              <span className="text-xs font-bold">Mock Exams</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* View Overview Link */}
                      <button
                        onClick={() => router.push(`/student/course/${courseId}?tab=classroom`)}
                        className="btn btn-primary min-h-11 w-full whitespace-normal"
                      >
                        <span>View Course Content & Schedule</span>
                        <ArrowRight size={14} />
                      </button>

                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Quick Explore Teaser inside Enrolled Tab */}
          <div className="mt-12 p-6 rounded-2xl bg-white border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary text-white">
                Looking for more?
              </span>
              <h3 className="text-xl font-semibold text-ink">Explore Other Academic Batches & Test Series</h3>
              <p className="text-sm text-gray-600">
                Browse our complete catalogue of live crash courses, intensive revision batches, and test series for {studentGoal}.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('EXPLORE')}
              className="btn btn-outline min-h-11 shrink-0"
            >
              <Compass size={16} />
              <span>Explore {studentGoal} Batches</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* SECTION 2: EXPLORE ALL BATCHES TAB */}
      {activeTab === 'EXPLORE' && (
        <div className="space-y-6">
          
          {/* Filter Pills Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            <button
              onClick={() => setSelectedGoalFilter('RECOMMENDED')}
              className={`min-h-10 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors border flex items-center gap-1.5 ${
                selectedGoalFilter === 'RECOMMENDED'
                  ? 'bg-primary-100 text-primary-700 border-primary'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Sparkles size={13} />
              <span>Recommended ({studentGoal})</span>
            </button>

            <button
              onClick={() => setSelectedGoalFilter('CLASS')}
              className={`min-h-10 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors border ${
                selectedGoalFilter === 'CLASS'
                  ? 'bg-primary-100 text-primary-700 border-primary'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              Same Class ({studentClass})
            </button>

          </div>

          {/* Available Batches Grid */}
          {loadingCourses ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-80 bg-gray-100 rounded-2xl animate-pulse border border-gray-200"></div>
              ))}
            </div>
          ) : filteredAvailableCourses.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-gray-200 p-8 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
                <BookOpen size={26} />
              </div>
              <h4 className="font-semibold text-gray-800 text-base">No batches found for this selection</h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Try clearing your search query. Only courses matching {studentGoal} are shown here.
              </p>
              <button
                onClick={() => { setSelectedGoalFilter('RECOMMENDED'); setSearchQuery(''); }}
                className="btn btn-primary min-h-11"
              >
                Reset search
              </button>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filteredAvailableCourses.map((course: any) => {
                const cId = course._id || course.id;
                const isAlreadyEnrolled = enrolledCourseIds.has(cId?.toString());
                const isGoalMatch = matchesStudentGoal(course);
                
                const { ink, tint } = courseTint(course.color);

                const discount = course.actualFee && course.fee && course.actualFee > course.fee
                  ? Math.round(((course.actualFee - course.fee) / course.actualFee) * 100)
                  : null;

                return (
                  <motion.div
                    key={cId}
                    variants={itemVariants}
                    className="flex flex-col rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-card"
                  >
                    {/* Header */}
                    <div className="p-5 relative space-y-3" style={{ background: tint, color: ink }}>
                      <div className="flex items-center gap-2 flex-wrap">
                        {isAlreadyEnrolled ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary text-white flex items-center gap-1">
                            <CheckCircle2 size={11} /> Enrolled
                          </span>
                        ) : isGoalMatch ? (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent text-ink flex items-center gap-1">
                            <Sparkles size={11} /> Goal Match
                          </span>
                        ) : null}

                        {course.targetExam && (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white">
                            {course.targetExam}
                          </span>
                        )}
                        {courseClassLabel(course) && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white">
                            {courseClassLabel(course)}
                          </span>
                        )}
                        {course.badge && (
                          <span className="ml-auto text-xs font-semibold px-2.5 py-0.5 rounded-full bg-accent text-ink">
                            {course.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="font-semibold text-lg leading-snug line-clamp-2" style={{ color: ink }}>
                        {course.name}
                      </h3>
                      {course.subtitle && (
                        <p className="text-sm line-clamp-1">
                          {course.subtitle}
                        </p>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="flex-1 flex flex-col p-5 justify-between space-y-5">
                      
                      {/* Feature Bullets */}
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-gray-600">Curriculum Inclusions</p>
                        <ul className="space-y-1.5">
                          {(course.features || [
                            "Interactive Live Classes & Archives",
                            "Daily DPPs with Video Solutions",
                            "All India Test Series (AITS) CBT",
                            "24/7 Doubt Engine Support"
                          ]).slice(0, 3).map((f: string, fi: number) => (
                            <li key={fi} className="flex items-start gap-2 text-sm text-gray-700">
                              <CheckCircle2 size={14} className="text-primary shrink-0 mt-0.5" />
                              <span className="leading-tight font-medium line-clamp-1">{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Pricing & Navigation Action */}
                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            {course.actualFee && course.actualFee > (course.fee || 0) && (
                              <span className="text-xs font-bold text-gray-500 line-through">
                                ₹{course.actualFee.toLocaleString()}
                              </span>
                            )}
                            <span className="text-xl font-semibold text-ink">
                              ₹{course.fee?.toLocaleString() || 0}
                            </span>
                          </div>
                          {discount && (
                            <span className="text-xs font-bold text-emerald-700">
                              Save {discount}%
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => router.push(`/student/course/${cId}`)}
                          className={`min-h-11 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors flex items-center gap-1.5 ${
                            isAlreadyEnrolled
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold'
                              : 'bg-primary hover:bg-primary-700 text-white'
                          }`}
                        >
                          <span>{isAlreadyEnrolled ? 'Go to Batch' : 'Explore Batch'}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>

                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

        </div>
      )}

    </div>
  );
}
