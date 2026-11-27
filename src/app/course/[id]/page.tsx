"use client";

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import PrepzoLogo from '@/components/PrepzoLogo';
import { 
  BookOpen, 
  Clock, 
  CheckCircle2, 
  Trophy, 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Loader2, 
  LogOut, 
  GraduationCap, 
  Layers, 
  FileCheck, 
  HelpCircle, 
  Video, 
  MessageSquare, 
  ChevronDown, 
  Play, 
  Sparkles, 
  Shield,
  Compass,
  Check,
  Globe,
  Lock
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { LoginModal, type PortalUser } from '@/components/LoginModal';
import { ShaktiPlanner } from '@/components/course/ShaktiPlanner';

const calculateDuration = (start: any, end: any, fallback: string) => {
  if (start && end) {
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 30) {
      const months = Math.round(diffDays / 30);
      return `${months} Month${months !== 1 ? 's' : ''}`;
    }
    return `${diffDays} Day${diffDays !== 1 ? 's' : ''}`;
  }
  return fallback || 'Full Academic Session';
};

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

function RazorpayPaymentModal({ course, onClose, onAuthError }: { course: any; onClose: () => void; onAuthError: () => void }) {
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      onAuthError();
      return;
    }
    setLoading(true);
    try {
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        throw new Error('Razorpay SDK failed to load. Please check your internet connection.');
      }

      const res = await fetch('/api/v1/payments/razorpay/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId: course._id })
      });
      const data = await res.json();
      
      if (!res.ok || !data.success) {
        if (res.status === 401 || data.message?.toLowerCase().includes('token') || data.message?.toLowerCase().includes('auth')) {
          onAuthError();
          return;
        }
        throw new Error(data.message || 'Payment initiation failed');
      }

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: "Prepzo",
        description: data.course?.name || course.name || "Course Payment",
        order_id: data.orderId,
        prefill: {
          name: data.user?.name || '',
          email: data.user?.email || '',
          contact: data.user?.phone || ''
        },
        theme: {
          color: "#0B132B"
        },
        handler: async function (response: any) {
          toast.loading('Verifying payment...');
          try {
            const verifyRes = await fetch('/api/v1/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                courseId: course._id
              })
            });
            const verifyData = await verifyRes.json();
            toast.dismiss();
            if (verifyData.success) {
              toast.success('Payment successful! Enrolled in course.');
              window.location.href = `/payment/status?status=success&txnid=${response.razorpay_order_id}&courseId=${course._id}`;
            } else {
              toast.error(verifyData.message || 'Payment verification failed.');
              setLoading(false);
            }
          } catch (vErr: any) {
            toast.dismiss();
            toast.error(vErr.message || 'Verification error');
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100">
        
        <div className="bg-gradient-to-r from-[#0B132B] to-[#1E293B] text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-xl text-[#C99A2E]">
              ₹
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Course Checkout</h3>
              <p className="text-xs text-[#C99A2E] font-medium">Secured by Razorpay</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
        </div>

        <div className="p-6 sm:p-7">
          <div className="rounded-2xl border border-gray-200/80 bg-gray-50/80 p-5 mb-6 space-y-3">
            <div>
              <span className="text-[11px] font-bold text-[#0B132B] uppercase tracking-wider">Selected Batch</span>
              <h4 className="font-bold text-gray-900 text-base leading-tight mt-0.5">{course.name}</h4>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-gray-200 border-dashed">
              <span className="text-sm font-semibold text-gray-500">Total Payable</span>
              <span className="text-2xl font-black text-gray-900">₹{course.fee?.toLocaleString() || 0}</span>
            </div>
          </div>

          <div className="bg-emerald-50 text-emerald-800 rounded-xl p-3.5 mb-6 flex items-center gap-3 text-xs font-medium border border-emerald-200/60">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>Instant batch access & study materials unlock upon payment.</span>
          </div>

          <button onClick={handlePay} disabled={loading}
            className="w-full py-4 rounded-2xl text-white font-black text-base transition-all shadow-xl shadow-amber-500/20 hover:shadow-amber-500/30 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg, #0B132B, #1C2541)' }}>
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin text-[#C99A2E]" />
                <span>Opening Gateway...</span>
              </>
            ) : (
              <>
                <span>Pay ₹{course.fee?.toLocaleString() || 0} via Razorpay</span>
                <ArrowRight size={18} className="text-[#C99A2E]" />
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-gray-400 font-medium mt-4 flex items-center justify-center gap-1.5">
            <Shield size={13} /> 256-bit Encrypted • UPI, Cards, Netbanking Supported
          </p>
        </div>
      </motion.div>
    </div>
  );
}

// Payment (Razorpay) needs only a real name and phone; email is optional.
function isProfileIncomplete(u: any) {
  const bad = (v?: string) => !v || !String(v).trim() || v === '.' || v === 'Student';
  return bad(u?.firstName) || bad(u?.lastName) || !u?.phone || u?.metadata?.isProfileIncomplete === true;
}

// Target exam id used in the student profile (see LoginModal EXAM_GOALS).
function courseGoalId(course: any): string | undefined {
  const t = `${course?.targetExam || ''} ${course?.name || ''}`;
  if (/neet/i.test(t)) return 'NEET';
  if (/jee/i.test(t)) return 'IIT-JEE';
  return undefined;
}

export default function PublicCourseOverviewPage({ identifier }: { identifier?: string } = {}) {
  const params = useParams();
  const id = identifier || params?.id;
  const router = useRouter();

  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [activeTab, setActiveTab] = useState<'description' | 'classroom' | 'test-series' | 'faculties' | 'faqs'>('description');
  const [showPayment, setShowPayment] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  // Test the student tapped before signing in; opened right after login.
  const pendingExamRef = useRef<any>(null);
  const testsSectionRef = useRef<HTMLDivElement>(null);
  
  // Dynamic exams list for test series
  const [exams, setExams] = useState<any[]>([]);
  const [loadingExams, setLoadingExams] = useState(false);

  // Other available courses
  const [allCourses, setAllCourses] = useState<any[]>([]);
  const [loadingOtherCourses, setLoadingOtherCourses] = useState(false);
  const [exploreFilter, setExploreFilter] = useState<'GOAL' | 'CLASS' | 'ALL'>('GOAL');
  
  // Interactive UI state for subjects preview
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // Check current user
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      if (storedUser && token) {
        try { setUser(JSON.parse(storedUser)); } catch (e) {}
      } else {
        setUser(null);
      }
    };
    checkAuth();
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }, []);

  // Fetch public course data
  useEffect(() => {
    if (!id) return;
    fetch(`/api/v1/public/courses/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setCourse(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  // Load All Other Courses for Exploration
  useEffect(() => {
    setLoadingOtherCourses(true);
    fetch('/api/v1/public/courses')
      .then(res => res.json())
      .then(data => {
        if (data && data.success && Array.isArray(data.data)) {
          setAllCourses(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingOtherCourses(false));
  }, []);

  // Check enrollment
  useEffect(() => {
    if (!id || !user || !course?._id) return;
    const token = localStorage.getItem('token');
    if (!token) return;

    fetch('/api/v1/batches/my-batches', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          const isUserEnrolled = data.data.some((batch: any) => 
            batch.courseId?._id === course._id || batch.courseId === course._id
          );
          if (isUserEnrolled) {
            setIsEnrolled(true);
          }
        }
      })
      .catch(console.error);
  }, [id, user, course?._id]);

  // Load Exams for test series
  useEffect(() => {
    if (!id) return;
    const token = localStorage.getItem('token');
    setLoadingExams(true);
    fetch(`/api/v1/public/courses/${id}/exams`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          // Keep every published exam in the course list. The previous eight-item
          // cap hid free tests because the API returns the paid chapter tests first.
          setExams([...data.data].sort((a, b) => {
            if (a.accessMode === b.accessMode) return 0;
            return a.accessMode === 'FREE' ? -1 : 1;
          }));
        }
      })
      .catch(console.error)
      .finally(() => setLoadingExams(false));
  }, [id]);

  const handleExamAccess = (exam: any) => {
    const token = localStorage.getItem('token');
    if (!token || !user) {
      pendingExamRef.current = exam;
      toast('Please login to continue.', { icon: '👋' });
      setIsLoginModalOpen(true);
      return;
    }
    if (exam.accessMode === 'FREE' || isEnrolled) {
      router.push(`/student/exams/${exam._id}/play`);
      return;
    }
    handleBuyClick();
  };

  const showTests = () => {
    setActiveTab('test-series');
    requestAnimationFrame(() => {
      const el = testsSectionRef.current;
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' });
    });
  };

  // After login on this page: open the test the student tapped, otherwise
  // take them straight to the free tests.
  const handleLoggedIn = (loggedIn: PortalUser | null) => {
    if (!loggedIn) return;
    setUser(loggedIn);
    const exam = pendingExamRef.current;
    pendingExamRef.current = null;
    if (loggedIn.role && loggedIn.role !== 'student') return;
    if (exam) {
      if (exam.accessMode === 'FREE') {
        router.push(`/student/exams/${exam._id}/play`);
      } else {
        handleBuyClick(loggedIn);
      }
      return;
    }
    if (exams.some((e) => e.accessMode === 'FREE')) {
      showTests();
      toast.success('Your free tests are ready. Start any one below.');
    }
  };

  const handleAuthError = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setShowPayment(false);
    toast.error('Please login to continue.');
    setIsLoginModalOpen(true);
  };

  const handleBuyClick = (who: any = user) => {
    const token = localStorage.getItem('token');
    if (!token || !who) {
      toast('Please login to continue.', { icon: '👋' });
      setIsLoginModalOpen(true);
      return;
    }
    if (isProfileIncomplete(who)) {
      toast.error('Please complete your profile details before enrolling.');
      setTimeout(() => {
        router.push(`/${who.role || 'student'}/profile`);
      }, 1500);
      return;
    }
    router.push(`/checkout/${course._id}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('Logged out successfully');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#0B132B] animate-spin mb-3" />
        <p className="text-sm font-bold text-gray-500">Loading batch details...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-black text-gray-800 mb-2">Batch Not Found</h2>
        <p className="text-gray-500 mb-6 text-sm">The course or batch you are looking for does not exist or has been retired.</p>
        <button onClick={() => router.push('/')} className="px-6 py-2.5 rounded-xl bg-[#0B132B] text-white font-bold text-sm shadow-md">
          Return to Home
        </button>
      </div>
    );
  }

  const durationStr = calculateDuration(course.startDate, course.endDate, course.duration);
  const profileIncomplete = Boolean(user && isProfileIncomplete(user));
  const discountPercent = course.actualFee && course.actualFee > course.fee
    ? Math.round(((course.actualFee - course.fee) / course.actualFee) * 100)
    : 0;

  const targetGoal = course.targetExam || user?.metadata?.targetExam || 'NEET';
  const targetClass = course.targetClass || user?.metadata?.studentClass || 'Class 11';

  // Filter other courses
  const otherCourses = allCourses.filter(c => (c._id || c.id) !== id);
  const filteredExploreCourses = otherCourses.filter(c => {
    if (exploreFilter === 'GOAL') {
      return !c.targetExam || c.targetExam === targetGoal || c.targetExam === 'ALL';
    }
    if (exploreFilter === 'CLASS') {
      return !c.targetClass || c.targetClass === targetClass || c.targetClass === 'ALL';
    }
    return true;
  });

  // A course can only render subjects selected from the admin Subject Library.
  // No goal-based fallback is used: it would show curriculum that has not been configured.
  const getDynamicSubjects = (c: any) => {
    if (!Array.isArray(c?.subjects)) return [];
    return c.subjects.map((subject: any) => {
      const librarySubject = subject?.librarySubjectId || {};
      return {
        name: librarySubject.name || '',
        icon: librarySubject.icon || '📖',
        chapters: librarySubject.chaptersCount ?? 0,
        dpps: librarySubject.dppsCount ?? 0,
        tests: librarySubject.testsCount ?? 0,
        topics: Array.isArray(librarySubject.topics) ? librarySubject.topics : []
      };
    }).filter((subject: any) => Boolean(subject.name));
  };

  const defaultSubjects = getDynamicSubjects(course);
  const activeSubject = defaultSubjects.some((subject: any) => subject.name === selectedSubject)
    ? selectedSubject
    : (defaultSubjects[0]?.name || '');

  const getDynamicSyllabus = (c: any): Record<string, string[]> => Object.fromEntries(
    getDynamicSubjects(c).map((subject: any) => [subject.name, subject.topics])
  );

  const syllabusChapters = getDynamicSyllabus(course);

  // Dynamic FAQs calculation
  const getDynamicFaqs = (c: any) => {
    if (c?.faqs && Array.isArray(c.faqs) && c.faqs.length > 0) {
      return c.faqs;
    }

    const courseName = c?.name || 'this batch';
    const exam = c?.targetExam || 'Competitive Exams';
    const cls = c?.targetClass || 'Class 11 & 12';
    const fee = c?.fee ? `₹${c.fee.toLocaleString()}` : 'the course fee';
    const startDateStr = c?.startDate 
      ? new Date(c.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : 'upon enrollment';

    return [
      {
        q: `Who can enroll in ${courseName} and what are the eligibility criteria?`,
        a: `This batch is specifically tailored for ${cls} students preparing for ${exam}. All concepts are covered comprehensively from basic fundamentals up to exam level.`
      },
      {
        q: 'How can I access live lectures, recorded videos, and class notes?',
        a: `Classes start ${startDateStr}. Once enrolled, all live streams, HD recordings, daily downloadable PDF notes, and DPPs are immediately accessible under your Classroom portal.`
      },
      {
        q: 'Will Daily Practice Problems (DPP) with video solutions be provided?',
        a: 'Yes! After every single lecture, a curated DPP set containing high-yield MCQs is provided with complete step-by-step video solutions and instant performance analysis.'
      },
      {
        q: 'How does the Doubt Engine work during and after classes?',
        a: 'Students can ask doubts live during sessions, or upload questions 24/7 on the dedicated Doubt Resolution Portal for fast responses from verified subject experts.'
      },
      {
        q: `What is the schedule and pattern of Mock Tests included in ${fee}?`,
        a: `The batch includes regular bi-weekly chapter tests, part tests, and full-syllabus All India Mock Tests matching the exact ${exam} computer-based interface with detailed rank analytics.`
      },
      {
        q: 'Until when will the batch recordings and materials remain valid?',
        a: `Batch recordings and study materials will remain active and accessible in your library throughout your active academic session.`
      }
    ];
  };

  const batchFaqs = getDynamicFaqs(course);

  // Dynamic Curriculum Deliverables calculation
  const getDynamicDeliverables = (c: any) => {
    const access = c?.access || {};
    const deliverables = [];

    deliverables.push({
      icon: <Video size={20} />,
      title: access.liveClasses !== false ? 'Live & HD Recorded Lectures' : 'HD Recorded Video Library',
      desc: access.liveClasses !== false 
        ? 'Interactive live sessions with top faculties + 24/7 unlimited access to HD class archives.'
        : 'Structured high-definition video lectures accessible anytime for self-paced learning.'
    });

    if (access.dpps !== false) {
      deliverables.push({
        icon: <FileCheck size={20} />,
        title: 'Daily DPPs with Video Solutions',
        desc: 'Daily practice problem sets after every lecture with step-by-step video hints.'
      });
    }

    if (access.testSeries !== false) {
      deliverables.push({
        icon: <Trophy size={20} />,
        title: 'All India Test Series (AITS)',
        desc: `Exam simulation mock tests strictly matching ${c?.targetExam || 'official'} pattern with All India Rank & analytics.`
      });
    }

    if (access.studyMaterials !== false) {
      deliverables.push({
        icon: <BookOpen size={20} />,
        title: 'Class Notes & Revision Sheets',
        desc: 'Teacher handwritten annotations, chapter-wise formula summaries, and downloadable PDF modules.'
      });
    }

    deliverables.push({
      icon: <MessageSquare size={20} />,
      title: '24/7 Smart Doubt Engine',
      desc: 'Dedicated subject experts resolve your doubts with fast turnaround times and video explanations.'
    });

    deliverables.push({
      icon: <GraduationCap size={20} />,
      title: 'Personalized Strategy & Mentorship',
      desc: 'Regular time management workshops, test performance audits, and rank booster strategy sessions.'
    });

    return deliverables;
  };

  const batchDeliverables = getDynamicDeliverables(course);
  const isShaktiSeries = /shakti/i.test(course?.name || '') || /shakti/i.test(course?.tag || '');

  // Dynamic Features List
  const dynamicFeatures = (course.features && course.features.length > 0)
    ? course.features
    : [
        `Complete ${course.targetExam || 'Exam'} syllabus coverage from scratch to advanced level`,
        `Interactive Live Classes & 24/7 HD Recorded Video Library`,
        `Daily Practice Problems (DPPs) with step-by-step Video Solutions`,
        `All India Mock Test Series (AITS) matching NTA Computer-Based Test pattern`,
        `Handwritten Class Notes & PDF Formula Revision Modules`,
        `24/7 Dedicated Subject Specialist Doubt Resolution Engine`
      ];

  // Dynamic Best For
  const dynamicBestFor = (course.bestFor && course.bestFor.length > 0)
    ? course.bestFor
    : [
        `Aspirants preparing for ${course.targetExam || 'Competitive Exams'}`,
        `Students of ${course.targetClass || 'Class 11 / 12 & Droppers'}`,
        `${course.medium || 'Hinglish/English'} Medium Students`
      ];

  const isJeeSeries = /jee/i.test(String(course.targetExam || '')) || /shakti/i.test(String(course.name || ''));
  const scheduleEyebrow = `${isJeeSeries ? 'Shakti schedule' : 'Course schedule'} · ${course.targetExam || 'Exam preparation'}`;
  const scheduleTitle = isJeeSeries ? 'Build your exam power, date by date.' : 'Build your exam preparation, step by step.';
  const scheduleSubtitle = isJeeSeries
    ? 'One ladder from chapter tests to part tests to full mocks, planned around both JEE Main sessions.'
    : 'A clear ladder from focused practice to chapter tests and full-length assessments.';
  const scheduleChips = isJeeSeries
    ? ['Series live · 25 Nov', 'Session 1 · 20–28 Jan', 'Session 2 · 2–7 Apr']
    : ['Live course schedule', 'Chapter practice', 'Full-length assessments'];

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans pb-24 text-gray-900">
      <LoginModal
        isOpen={isLoginModalOpen}
        redirectOnSuccess={false}
        variant="course"
        courseGoal={courseGoalId(course)}
        onSuccess={handleLoggedIn}
        onClose={() => {
          setIsLoginModalOpen(false);
          if (!localStorage.getItem('token')) pendingExamRef.current = null;
          const storedUser = localStorage.getItem('user');
          if (storedUser) setUser(JSON.parse(storedUser));
        }}
      />

      {/* Top Main Navbar */}
      <header className="sticky top-0 inset-x-0 z-50 bg-[#0B132B] text-white shadow-md border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center py-1">
              <PrepzoLogo variant="light" size="sm" />
            </Link>
            <div className="hidden md:flex items-center text-xs text-gray-400 gap-2 border-l border-gray-700 pl-4">
              <span>Study Portal</span>
              <span>/</span>
              <span className="text-[#C99A2E] font-semibold">{course.targetExam || 'Batches'}</span>
              <span>/</span>
              <span className="text-gray-300 truncate max-w-[200px]">{course.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.push('/')} 
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10 hidden sm:block"
            >
              Back to Home
            </button>
            <button
              onClick={() => router.push('/explore-courses')}
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10 hidden sm:block"
            >
              Explore Courses
            </button>
            
            {user ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => router.push(`/${user.role}/dashboard`)} 
                  className="text-xs font-bold text-[#0B132B] bg-[#C99A2E] hover:bg-[#b58724] px-4 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5"
                >
                  Go to Portal
                </button>
                <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-400 transition-colors rounded-xl hover:bg-white/10" title="Logout">
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsLoginModalOpen(true)} 
                className="text-xs font-bold text-[#0B132B] bg-[#C99A2E] hover:bg-[#b58724] px-4 py-2 rounded-xl transition-all shadow-md"
              >
                Login / Register
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Course hero banner */}
      <section className="bg-gradient-to-r from-[#0B132B] via-[#111C3A] to-[#1C2541] text-white pt-8 pb-10 border-b border-gray-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C99A2E]/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              {/* Badges / Tags Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                {course.targetExam && (
                  <span className="px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider bg-[#C99A2E] text-[#0B132B] shadow-sm">
                    {course.targetExam}
                  </span>
                )}
                {course.targetClass && (
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-white/15 text-white backdrop-blur-md border border-white/20">
                    {course.targetClass}
                  </span>
                )}
                {course.medium && (
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-gray-200 border border-white/15">
                    {course.medium} Medium
                  </span>
                )}
                {course.badge && (
                  <span className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {course.badge}
                  </span>
                )}
                {isEnrolled && (
                  <span className="px-3 py-1 rounded-lg text-xs font-black bg-emerald-500 text-white shadow-sm flex items-center gap-1">
                    <CheckCircle2 size={13} /> Enrolled
                  </span>
                )}
              </div>

              {/* Shakti-style schedule headline */}
              <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#C99A2E]">{scheduleEyebrow}</p>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                {scheduleTitle}
              </h1>

              <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed max-w-2xl">{scheduleSubtitle}</p>
              <p className="text-base sm:text-lg text-white/90 font-bold">{course.name}</p>

              {course.subtitle && (
                <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed max-w-2xl">
                  {course.subtitle}
                </p>
              )}

              {/* Key metadata chips */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-gray-300 font-medium">
                {scheduleChips.map((chip) => (
                  <div key={chip} className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-lg border border-white/10">
                    <Sparkles size={14} className="text-[#C99A2E]" />
                    <span>{chip}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-lg border border-white/10">
                  <Clock size={14} className="text-[#C99A2E]" />
                  <span>Duration: <strong className="text-white">{durationStr}</strong></span>
                </div>
                {course.startDate && (
                  <div className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-lg border border-white/10">
                    <Sparkles size={14} className="text-[#C99A2E]" />
                    <span>Starts: <strong className="text-white">{new Date(course.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong></span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-lg border border-white/10">
                  <Video size={14} className="text-[#C99A2E]" />
                  <span>Live & Recorded Lectures</span>
                </div>
              </div>
            </div>

            {/* Quick Hero CTA for Enrolled users */}
            {isEnrolled && (
              <div className="lg:self-center shrink-0">
                <button
                  onClick={() => router.push(`/student/batches`)}
                  className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm transition-all shadow-lg flex items-center gap-2"
                >
                  <Play size={18} fill="currentColor" />
                  <span>Go to My Classroom</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Secondary Sticky Navigation Bar - PW style */}
      <div className="sticky top-16 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center space-x-1 sm:space-x-8 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('description')}
              className={`py-4 px-2 sm:px-3 text-xs sm:text-sm font-black border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'description'
                  ? 'border-[#0B132B] text-[#0B132B]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <BookOpen size={16} className={activeTab === 'description' ? 'text-[#C99A2E]' : ''} />
              <span>Overview & Description</span>
            </button>

            <button
              onClick={() => setActiveTab('classroom')}
              className={`py-4 px-2 sm:px-3 text-xs sm:text-sm font-black border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'classroom'
                  ? 'border-[#0B132B] text-[#0B132B]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <Layers size={16} className={activeTab === 'classroom' ? 'text-[#C99A2E]' : ''} />
              <span>Classroom / Subjects</span>
            </button>

            <button
              onClick={() => setActiveTab('test-series')}
              className={`py-4 px-2 sm:px-3 text-xs sm:text-sm font-black border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'test-series'
                  ? 'border-[#0B132B] text-[#0B132B]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <FileCheck size={16} className={activeTab === 'test-series' ? 'text-[#C99A2E]' : ''} />
              <span>Test Series / Exams</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                NTA Style
              </span>
            </button>

            <button
              onClick={() => setActiveTab('faculties')}
              className={`py-4 px-2 sm:px-3 text-xs sm:text-sm font-black border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'faculties'
                  ? 'border-[#0B132B] text-[#0B132B]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <GraduationCap size={16} className={activeTab === 'faculties' ? 'text-[#C99A2E]' : ''} />
              <span>Faculties ({course.faculties?.length || 0})</span>
            </button>

            <button
              onClick={() => setActiveTab('faqs')}
              className={`py-4 px-2 sm:px-3 text-xs sm:text-sm font-black border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'faqs'
                  ? 'border-[#0B132B] text-[#0B132B]'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <HelpCircle size={16} className={activeTab === 'faqs' ? 'text-[#C99A2E]' : ''} />
              <span>FAQs & Support</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left / Center Tab Content */}
          <div className="lg:w-2/3 w-full space-y-8">
            
            {/* TAB 1: DESCRIPTION / OVERVIEW */}
            {activeTab === 'description' && (
              <div className="space-y-6 animate-fadeIn">
                {/* About Box */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <h2 className="text-xl font-black text-[#0B132B] mb-4 flex items-center gap-2.5">
                    <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                    About this Batch
                  </h2>
                  <p className="text-gray-700 text-sm sm:text-base leading-relaxed font-medium whitespace-pre-wrap">
                    {course.description || "The ultimate preparation program carefully designed by top educators to help you achieve top ranks in competitive examinations with comprehensive concept coverage, daily problem solving, and rigorous national mock tests."}
                  </p>
                </div>

                {isShaktiSeries && (
                  <ShaktiPlanner onEnroll={() => handleBuyClick()} isEnrolled={isEnrolled} />
                )}

                {/* Batch Highlights Grid - 6 Key Features */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <h2 className="text-xl font-black text-[#0B132B] mb-6 flex items-center gap-2.5">
                    <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                    What This Batch Includes
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {batchDeliverables.map((item: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-gray-50 border border-gray-200/60 flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-[#0B132B] text-[#C99A2E] flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <div>
                          <h4 className="font-black text-gray-900 text-sm">{item.title}</h4>
                          <p className="text-xs text-gray-600 mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* What you will get list */}
                {dynamicFeatures.length > 0 && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                    <h2 className="text-xl font-black text-[#0B132B] mb-6 flex items-center gap-2.5">
                      <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                      Curriculum Deliverables
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      {dynamicFeatures.map((feat: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-3 p-3.5 rounded-2xl bg-gray-50 border border-gray-200/60">
                          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                          <span className="text-gray-800 font-semibold text-sm leading-snug">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Best Suited For */}
                {dynamicBestFor.length > 0 && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                    <h2 className="text-xl font-black text-[#0B132B] mb-5 flex items-center gap-2.5">
                      <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                      Who is this Batch For?
                    </h2>
                    <div className="flex flex-wrap gap-2.5">
                      {dynamicBestFor.map((bf: string, idx: number) => (
                        <span key={idx} className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold">
                          🎯 {bf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Faculty Snapshot */}
                {course.faculties?.length > 0 && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-black text-[#0B132B] flex items-center gap-2.5">
                        <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                        Faculty Mentors Preview
                      </h2>
                      <button 
                        onClick={() => setActiveTab('faculties')}
                        className="text-xs font-bold text-[#0B132B] hover:text-[#C99A2E] transition-colors flex items-center gap-1"
                      >
                        <span>View All Faculties</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {course.faculties.slice(0, 2).map((f: any) => {
                        const name = `${f.firstName || ''} ${f.lastName || ''}`.trim() || 'Educator';
                        const subject = f.metadata?.subject || f.metadata?.designation || 'Faculty Mentor';
                        return (
                          <div key={f._id} className="p-4 rounded-2xl bg-gray-50 border border-gray-200/70 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-[#0B132B] text-[#C99A2E] font-black text-sm flex items-center justify-center shrink-0 overflow-hidden">
                              {f.profilePictureUrl ? (
                                <img src={f.profilePictureUrl} alt={name} className="w-full h-full object-cover" />
                              ) : (
                                `${f.firstName?.[0] || 'T'}${f.lastName?.[0] || ''}`
                              )}
                            </div>
                            <div>
                              <h4 className="font-black text-gray-900 text-sm leading-tight">{name}</h4>
                              <p className="text-xs text-gray-500 font-medium mt-0.5">{subject}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CLASSROOM / SUBJECTS */}
            {activeTab === 'classroom' && (
              <div className="space-y-6 animate-fadeIn">
                {/* Subject Selector Strip */}
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <h2 className="text-xl font-black text-[#0B132B] mb-2 flex items-center gap-2.5">
                    <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                    Batch Subjects & Syllabus Structure
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mb-6 font-medium">
                    Explore chapters, daily DPP sets, and lecture roadmaps planned for this session.
                  </p>

                  {defaultSubjects.length ? <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                    {defaultSubjects.map((subj) => (
                      <button
                        key={subj.name}
                        onClick={() => setSelectedSubject(subj.name)}
                        className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden ${
                          activeSubject === subj.name
                            ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-md'
                            : 'bg-gray-50 text-gray-800 border-gray-200/80 hover:bg-gray-100/80'
                        }`}
                      >
                        <span className="text-2xl mb-2 block">{subj.icon}</span>
                        <h4 className="font-black text-sm leading-tight">{subj.name}</h4>
                        <p className={`text-[11px] mt-1 font-semibold ${activeSubject === subj.name ? 'text-[#C99A2E]' : 'text-gray-500'}`}>
                          {subj.chapters} Chapters • {subj.dpps} DPPs
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Chapter Roadmap for Selected Subject */}
                  <div className="border border-gray-200/80 rounded-2xl p-5 bg-gray-50/50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-black text-gray-900 text-base flex items-center gap-2">
                        <span>{activeSubject || 'Course'} Syllabus Roadmap</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#0B132B] text-[#C99A2E] font-bold">
                          {syllabusChapters[activeSubject]?.length || 0} Planned Modules
                        </span>
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {(syllabusChapters[activeSubject] || []).map((ch, idx) => (
                        <div 
                          key={idx} 
                          className="p-3.5 rounded-xl bg-white border border-gray-200/70 flex items-center justify-between hover:border-gray-300 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-gray-100 text-gray-700 font-bold text-xs flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="font-bold text-gray-800 text-xs sm:text-sm">{ch}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400">
                            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-gray-100 text-gray-600">Lecture + Notes + DPP</span>
                            <BookOpen size={14} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  </> : (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-sm text-gray-600">
                      Subjects will appear here after the course administrator adds them from the Subject Library.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: TEST SERIES / EXAMS */}
            {activeTab === 'test-series' && (
              <div ref={testsSectionRef} className="space-y-6 animate-fadeIn">
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-xl font-black text-[#0B132B] flex items-center gap-2.5">
                        <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                        Mock Tests & All India Test Series (AITS)
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
                        Full NTA Computer Based Test (CBT) simulator with instant All India Rank and AI analysis.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Included Free with Batch
                      </span>
                    </div>
                  </div>

                  {loadingExams ? (
                    <div className="py-12 flex flex-col items-center justify-center">
                      <Loader2 className="w-8 h-8 text-[#0B132B] animate-spin mb-2" />
                      <p className="text-xs text-gray-500 font-semibold">Loading scheduled test series...</p>
                    </div>
                  ) : exams.length > 0 ? (
                    <div className="space-y-4">
                      {exams.map((exam, idx) => (
                        <div 
                          key={exam._id || idx}
                          className="p-5 rounded-2xl bg-gradient-to-r from-gray-50 to-white border border-gray-200/80 hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-[#0B132B] text-[#C99A2E]">
                                {exam.pattern || course.targetExam || 'CBT TEST'}
                              </span>
                              <span className="text-xs font-bold text-gray-500">
                                Test #{idx + 1}
                              </span>
                              {exam.accessMode === 'FREE' ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">Free</span>
                              ) : !isEnrolled ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1"><Lock size={10} /> Locked</span>
                              ) : null}
                            </div>
                            <h4 className="font-black text-gray-900 text-base">{exam.title || exam.name || `Full Syllabus Mock Exam ${idx + 1}`}</h4>
                            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 font-medium">
                              <span>⏱ {exam.duration || 180} Mins</span>
                              <span>•</span>
                              <span>📊 {exam.totalMarks || 300} Total Marks</span>
                              <span>•</span>
                              <span>❓ {exam.questionsCount || 75} Questions</span>
                            </div>
                          </div>

                          <div className="sm:self-center shrink-0">
                            <div className="flex flex-col items-stretch sm:items-end gap-2">
                            {(exam.accessMode === 'FREE' ? Boolean(user) : isEnrolled) ? (
                              <button 
                                onClick={() => handleExamAccess(exam)}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1C2541] text-[#C99A2E] font-black text-xs transition-all shadow flex items-center justify-center gap-1.5"
                              >
                                <span>Attempt Test</span>
                                <ArrowRight size={14} />
                              </button>
                            ) : exam.accessMode === 'FREE' ? (
                              <button 
                                onClick={() => handleExamAccess(exam)}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                              >
                                <span>Login to Start Free</span>
                                <ArrowRight size={14} />
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleExamAccess(exam)}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#C99A2E] hover:bg-[#B4881F] text-[#0B132B] font-black text-xs transition-all flex items-center justify-center gap-1.5"
                              >
                                <Lock size={14} />
                                <span>Unlock{course.fee ? ` · ₹${Number(course.fee).toLocaleString('en-IN')}` : ''}</span>
                              </button>
                            )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {[
                        { title: `${course.targetExam || course.name} Part Test 01`, duration: 180, marks: 300, q: 75 },
                        { title: `${course.targetExam || 'NEET/JEE'} Part Test 02 - Electromagnetism & Organic Basics`, duration: 180, marks: 300, q: 75 },
                        { title: `${course.targetExam || 'NEET/JEE'} Cumulative Major Test - Half Syllabus`, duration: 180, marks: 300, q: 75 },
                        { title: `${course.targetExam || 'NEET/JEE'} All India Grand Mock Test - Full Syllabus`, duration: 180, marks: 720, q: 200 },
                      ].map((item, idx) => (
                        <div key={idx} className="p-5 rounded-2xl bg-gray-50 border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-[#0B132B] text-[#C99A2E]">
                              SCHEDULED TEST #{idx + 1}
                            </span>
                            <h4 className="font-bold text-gray-900 text-sm sm:text-base">{item.title}</h4>
                            <p className="text-xs text-gray-500 font-medium">
                              ⏱ {item.duration} Mins • 📊 {item.marks} Marks • ❓ {item.q} Questions
                            </p>
                          </div>
                          <button 
                            onClick={() => handleBuyClick()}
                            className="px-4 py-2 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-xs transition-all"
                          >
                            {isEnrolled ? 'View Syllabus' : 'Unlock with Batch'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: FACULTIES */}
            {activeTab === 'faculties' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-xl font-black text-[#0B132B] flex items-center gap-2.5">
                      <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                      Meet Your Faculty Roster
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
                      Learn from India's top master educators with proven track records in producing single & double-digit AIRs.
                    </p>
                  </div>

                  {course.faculties?.length > 0 ? (
                    <div className="grid sm:grid-cols-2 gap-5">
                      {course.faculties.map((f: any) => {
                        const name = `${f.firstName || ''} ${f.lastName || ''}`.trim() || 'Educator';
                        const subject = f.metadata?.subject || f.metadata?.designation || 'Faculty Mentor';
                        const bio = f.metadata?.bio || f.metadata?.experience || 'Master Educator specialized in competitive exam preparation.';
                        
                        return (
                          <div 
                            key={f._id}
                            className="p-6 rounded-3xl bg-gradient-to-br from-gray-50 to-white border border-gray-200/80 hover:border-gray-300 hover:shadow-md transition-all flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center gap-4 mb-4">
                                <div className="w-16 h-16 rounded-2xl bg-[#0B132B] text-[#C99A2E] font-black text-lg flex items-center justify-center shadow-md overflow-hidden shrink-0">
                                  {f.profilePictureUrl ? (
                                    <img src={f.profilePictureUrl} alt={name} className="w-full h-full object-cover" />
                                  ) : (
                                    `${f.firstName?.[0] || 'T'}${f.lastName?.[0] || ''}`
                                  )}
                                </div>
                                <div>
                                  <h3 className="font-black text-gray-900 text-lg leading-tight">{name}</h3>
                                  <span className="inline-block mt-1 text-xs font-bold px-3 py-1 rounded-full bg-[#0B132B] text-[#C99A2E]">
                                    {subject}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-medium">
                                {bio}
                              </p>
                            </div>

                            <div className="mt-5 pt-4 border-t border-gray-200/60 flex items-center justify-between text-xs font-bold text-gray-500">
                              <span>⭐ 4.9/5 Rating</span>
                              <span className="text-emerald-700">Verified Mentor</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl bg-gray-50 border border-gray-200 text-center">
                      <GraduationCap size={40} className="mx-auto text-gray-400 mb-2" />
                      <h4 className="font-bold text-gray-800 text-base">Top Academic Mentors</h4>
                      <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
                        This batch is delivered by experienced senior faculty members with decades of mentoring experience in JEE/NEET.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: FAQS & SUPPORT */}
            {activeTab === 'faqs' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-xl font-black text-[#0B132B] flex items-center gap-2.5">
                      <span className="w-2.5 h-6 bg-[#C99A2E] rounded-full inline-block"></span>
                      Frequently Asked Questions
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
                      Have questions about batch scheduling, tests, or access? Find quick answers below.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {batchFaqs.map((faq, idx) => {
                      const isOpen = expandedFaq === idx;
                      return (
                        <div 
                          key={idx}
                          className="border border-gray-200/80 rounded-2xl overflow-hidden transition-all"
                        >
                          <button
                            onClick={() => setExpandedFaq(isOpen ? null : idx)}
                            className="w-full p-4 sm:p-5 text-left font-black text-gray-900 text-sm sm:text-base flex items-center justify-between gap-4 bg-gray-50/50 hover:bg-gray-50 transition-colors"
                          >
                            <span>{faq.q}</span>
                            <ChevronDown 
                              size={18} 
                              className={`text-gray-500 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
                            />
                          </button>
                          
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="p-4 sm:p-5 pt-0 text-xs sm:text-sm text-gray-600 font-medium leading-relaxed bg-gray-50/50 border-t border-gray-100">
                                  {faq.a}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Phone/tablet: the purchase card sits at the very end of a long page,
              so keep price + the same action pinned to the bottom of the screen. */}
          <div className="lg:hidden fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 backdrop-blur px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(11,19,43,0.08)]">
            <div className="mx-auto flex max-w-3xl items-center gap-3">
              <div className="min-w-0 shrink-0">
                <div className="flex items-baseline gap-1.5">
                  {course.actualFee && course.actualFee > course.fee && (
                    <span className="text-xs font-semibold text-gray-400 line-through">₹{course.actualFee.toLocaleString()}</span>
                  )}
                  <span className="text-xl font-extrabold text-[#0B132B]">₹{course.fee?.toLocaleString() || 0}</span>
                </div>
                {discountPercent > 0 && !isEnrolled && (
                  <span className="text-[11px] font-bold text-emerald-700">{discountPercent}% OFF</span>
                )}
              </div>
              {isEnrolled ? (
                <button
                  onClick={() => router.push(`/student/batches`)}
                  className="flex-1 rounded-xl py-3 text-sm font-bold text-white flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
                >
                  <Play size={16} fill="currentColor" /> Go to My Classroom
                </button>
              ) : profileIncomplete ? (
                <button
                  onClick={() => router.push(`/${user?.role || 'student'}/profile`)}
                  className="flex-1 rounded-xl py-3 text-sm font-bold text-white flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #EF4444, #B91C1C)' }}
                >
                  Complete Profile to Enroll <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  onClick={() => handleBuyClick()}
                  className="flex-1 rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #0B132B, #1C2541)' }}
                >
                  <span className="text-[#C99A2E]">{user ? 'Enroll Now' : 'Login to Enroll'}</span>
                  <ArrowRight size={16} className="text-[#C99A2E]" />
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Purchase & Batch Status Card */}
          <div className="lg:w-1/3 w-full">
            <div className="sticky top-32 bg-white rounded-3xl border border-gray-200/80 shadow-xl overflow-hidden">
              
              {/* Header Gradient Top Bar */}
              <div className="h-2.5 bg-gradient-to-r from-[#0B132B] via-[#C99A2E] to-[#0B132B]" />

              <div className="p-6 sm:p-7">
                {/* Pricing Display */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-black uppercase tracking-wider text-gray-400">Total Course Fee</span>
                    {discountPercent > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2.5">
                    {course.actualFee && course.actualFee > course.fee && (
                      <span className="text-xl sm:text-2xl font-bold text-gray-400 line-through">
                        ₹{course.actualFee.toLocaleString()}
                      </span>
                    )}
                    <span className="text-4xl sm:text-5xl font-black text-[#0B132B] tracking-tight">
                      ₹{course.fee?.toLocaleString() || 0}
                    </span>
                    <span className="text-xs font-bold text-gray-500">/ Full Session</span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1 font-medium">Inclusive of all taxes & test series access</p>
                </div>

                {/* Batch Checklist */}
                <div className="space-y-3 py-4 border-y border-gray-100 mb-6">
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span className="flex items-center gap-2">
                      <Clock size={15} className="text-[#C99A2E]" /> Validity
                    </span>
                    <span className="font-bold text-gray-900">{durationStr}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span className="flex items-center gap-2">
                      <GraduationCap size={15} className="text-[#C99A2E]" /> Target Exam
                    </span>
                    <span className="font-bold text-gray-900">{course.targetExam || 'General'}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span className="flex items-center gap-2">
                      <FileCheck size={15} className="text-[#C99A2E]" /> AITS Mock Tests
                    </span>
                    <span className="font-bold text-emerald-700">Included (Free)</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                    <span className="flex items-center gap-2">
                      <MessageSquare size={15} className="text-[#C99A2E]" /> Doubt Support
                    </span>
                    <span className="font-bold text-gray-900">24/7 Portal</span>
                  </div>
                </div>

                {/* Primary Action Button */}
                {isEnrolled ? (
                  <button 
                    onClick={() => router.push(`/student/batches`)}
                    className="w-full py-4 rounded-2xl text-white font-black text-base shadow-xl flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] active:scale-[0.99]"
                    style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
                  >
                    <Play size={18} fill="currentColor" />
                    <span>Go to My Classroom</span>
                  </button>
                ) : profileIncomplete ? (
                  <button 
                    onClick={() => router.push(`/${user.role || 'student'}/profile`)}
                    className="w-full py-4 rounded-2xl text-white font-black text-base transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] shadow-xl flex items-center justify-center gap-2 group"
                    style={{ background: 'linear-gradient(135deg, #EF4444, #B91C1C)' }}
                  >
                    <span>Complete Profile to Enroll</span>
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                ) : (
                  <button 
                    onClick={() => handleBuyClick()}
                    className="w-full py-4 rounded-2xl text-white font-black text-base transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 group"
                    style={{ background: 'linear-gradient(135deg, #0B132B, #1C2541)' }}
                  >
                    <span className="text-[#C99A2E]">{user ? 'Enroll in Batch Now' : 'Login / Register to Enroll'}</span>
                    <ArrowRight size={18} className="text-[#C99A2E] group-hover:translate-x-1 transition-transform" />
                  </button>
                )}

                {/* Security Guarantee */}
                <div className="mt-5 space-y-2">
                  <p className="text-[11px] text-center text-gray-400 font-medium flex items-center justify-center gap-1.5">
                    <Shield size={13} /> 100% Secure Checkout via Razorpay Gateway
                  </p>
                  <p className="text-[10px] text-center text-gray-400">
                    Instant access to live classes, recorded vault & DPPs upon enrollment.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>

        {/* Keep each course detail self-contained. Cross-course recommendations
            belong on /explore-courses, not below the current batch. */}
        {false && <>
        <section className="mt-16 pt-12 border-t border-gray-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-[#0B132B] text-[#C99A2E] flex items-center gap-1.5 shadow-sm">
                  <Compass size={14} /> Recommended Batches
                </span>
                <span className="text-xs font-bold text-gray-500">
                  Target: <strong className="text-gray-800">{targetGoal}</strong> • {targetClass}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0B132B] tracking-tight">
                Explore Other Batches & Courses
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">
                Discover more specialized preparation batches, crash courses, and test series for your target goal.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                onClick={() => setExploreFilter('GOAL')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all border ${
                  exploreFilter === 'GOAL'
                    ? 'bg-[#0B132B] text-[#C99A2E] border-[#0B132B] shadow-md ring-2 ring-[#C99A2E]/30'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                🎯 {targetGoal} Batches
              </button>

              <button
                onClick={() => setExploreFilter('CLASS')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all border ${
                  exploreFilter === 'CLASS'
                    ? 'bg-[#0B132B] text-[#C99A2E] border-[#0B132B] shadow-md ring-2 ring-[#C99A2E]/30'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                📚 {targetClass}
              </button>

              <button
                onClick={() => setExploreFilter('ALL')}
                className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all border ${
                  exploreFilter === 'ALL'
                    ? 'bg-[#0B132B] text-[#C99A2E] border-[#0B132B] shadow-md ring-2 ring-[#C99A2E]/30'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                🌟 All Available Batches
              </button>
            </div>
          </div>

          {/* Other Courses Grid */}
          {loadingOtherCourses ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-3xl p-6 border border-gray-200/70 animate-pulse space-y-4">
                  <div className="h-6 bg-gray-100 rounded w-2/3" />
                  <div className="h-4 bg-gray-100 rounded w-1/3" />
                  <div className="h-24 bg-gray-100 rounded-2xl" />
                </div>
              ))}
            </div>
          ) : filteredExploreCourses.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-gray-200 p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
                <BookOpen size={24} />
              </div>
              <h4 className="font-black text-gray-800 text-base">No other courses found under this filter</h4>
              <p className="text-xs text-gray-500">Try switching the filter to "All Available Batches" to see our complete catalogue.</p>
              <button
                onClick={() => setExploreFilter('ALL')}
                className="px-5 py-2 rounded-xl bg-[#0B132B] text-[#C99A2E] text-xs font-black hover:bg-[#1C2541] transition-all"
              >
                View All Batches
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExploreCourses.map((otherCourse: any) => {
                const cId = otherCourse._id || otherCourse.id;
                const otherDiscount = otherCourse.actualFee && otherCourse.fee && otherCourse.actualFee > otherCourse.fee
                  ? Math.round(((otherCourse.actualFee - otherCourse.fee) / otherCourse.actualFee) * 100)
                  : null;

                const isGoalMatch = otherCourse.targetExam === targetGoal || !otherCourse.targetExam;

                return (
                  <div
                    key={cId}
                    className="flex flex-col rounded-3xl overflow-hidden border border-gray-200/80 bg-white transition-all duration-300 shadow-sm hover:shadow-xl hover:border-[#0B132B] group"
                  >
                    {/* Header Banner */}
                    <div className="px-6 pt-6 pb-5 bg-gradient-to-br from-[#0B132B] via-[#111C3A] to-[#1E293B] text-white relative">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        {isGoalMatch && (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#C99A2E] text-[#0B132B] flex items-center gap-1 shadow-sm">
                            <Sparkles size={11} /> Goal Match
                          </span>
                        )}
                        {otherCourse.targetExam && (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 uppercase tracking-wider">
                            {otherCourse.targetExam}
                          </span>
                        )}
                        {otherCourse.targetClass && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 border border-white/20">
                            {otherCourse.targetClass}
                          </span>
                        )}
                        {otherCourse.badge && (
                          <span className="ml-auto text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-400 text-gray-900">
                            {otherCourse.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-white font-black text-lg leading-tight mb-1 line-clamp-2">
                        {otherCourse.name}
                      </h3>
                      <p className="text-gray-300 text-xs line-clamp-1">
                        {otherCourse.subtitle || otherCourse.description || 'Structured comprehensive exam batch.'}
                      </p>
                    </div>

                    {/* Body */}
                    <div className="flex-1 flex flex-col p-6 justify-between space-y-5">
                      
                      {/* Features */}
                      <div className="space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Batch Highlights</p>
                        <ul className="space-y-1.5">
                          {(otherCourse.features || [
                            "Interactive Live Classes & HD Recordings",
                            "Daily DPPs with Video Solutions",
                            "All India Test Series (AITS) CBT",
                            "24/7 Verified Doubt Assistance"
                          ]).slice(0, 3).map((f: string, fi: number) => (
                            <li key={fi} className="flex items-start gap-2 text-xs text-gray-700">
                              <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                              <span className="leading-tight font-medium line-clamp-1">{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Footer / Pricing & CTA */}
                      <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            {otherCourse.actualFee && otherCourse.actualFee > (otherCourse.fee || 0) && (
                              <span className="text-xs font-bold text-gray-400 line-through">
                                ₹{otherCourse.actualFee.toLocaleString()}
                              </span>
                            )}
                            <span className="text-xl font-black text-[#0B132B]">
                              ₹{otherCourse.fee?.toLocaleString() || 0}
                            </span>
                          </div>
                          {otherDiscount && (
                            <span className="text-[10px] font-bold text-emerald-700">
                              Save {otherDiscount}%
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => {
                            router.push(`/course/${cId}`);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1C2541] text-[#C99A2E] font-black text-xs transition-all shadow-sm flex items-center gap-1.5 group-hover:scale-105"
                        >
                          <span>Explore Batch</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        </>}

      </main>

      <AnimatePresence>
        {showPayment && <RazorpayPaymentModal course={course} onClose={() => setShowPayment(false)} onAuthError={handleAuthError} />}
      </AnimatePresence>
    </div>
  );
}
