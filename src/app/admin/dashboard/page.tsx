"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Users, GraduationCap, Video, FileCheck, Database, TrendingUp, Plus, ArrowUpRight, BookOpen, Calendar, Bell, BarChart2, Activity, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { adminAPI } from '@/api/admin';

// Brand tints (ground + dark text of the same colour) group the shortcuts and stats.
const TINTS = {
  primary: 'bg-primary-100 text-primary-700',
  secondary: 'bg-secondary-100 text-secondary-700',
  accent: 'bg-accent-100 text-accent-700',
};

const quickActions = [
  { label: 'Add Student', icon: Plus, tint: TINTS.primary, to: '/admin/students' },
  { label: 'Add Teacher', icon: GraduationCap, tint: TINTS.secondary, to: '/admin/teachers' },
  { label: 'Create Exam', icon: FileCheck, tint: TINTS.accent, to: '/admin/exams' },
  { label: 'Question Bank', icon: Database, tint: TINTS.primary, to: '/admin/question-banks' },
  { label: 'Manage Courses', icon: BookOpen, tint: TINTS.secondary, to: '/admin/courses' },
  { label: 'Study Materials', icon: FileText, tint: TINTS.accent, to: '/admin/study-materials' },
];

const typeColor = { student: 'bg-primary', material: 'bg-secondary', exam: 'bg-accent-600', live: 'bg-primary', fee: 'bg-accent-600' };

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) setUser(JSON.parse(stored));

    const fetchData = async () => {
      try {
        const res = await adminAPI.getDashboardData();
        if (res.data?.success) {
          setDashboardData(res.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      }
    };
    fetchData();
  }, []);

  const stats = [
    { label: 'Total Students', value: dashboardData?.overview?.totalStudents?.toString() || '0', change: 'Total Registered', icon: Users, tint: TINTS.primary, to: '/admin/students' },
    { label: 'Active Teachers', value: dashboardData?.overview?.totalTeachers?.toString() || '0', change: 'Total Registered', icon: GraduationCap, tint: TINTS.secondary, to: '/admin/teachers' },
    { label: 'Live Classes Today', value: dashboardData?.overview?.activeClassesToday?.toString() || '0', change: 'Ongoing', icon: Video, tint: TINTS.accent, to: '/admin/live-classes' },
    { label: 'Exams Conducted', value: dashboardData?.overview?.totalExams?.toString() || '0', change: 'Total Created', icon: FileCheck, tint: TINTS.primary, to: '/admin/exams' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const getActivityRoute = (type: string) => {
    switch (type) {
      case 'student': return '/admin/students';
      case 'exam': return '/admin/exams';
      case 'material': return '/admin/study-materials';
      case 'live': return '/admin/live-classes';
      case 'fee': return '/admin/fees';
      default: return '/admin/students';
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">{greeting}</p>
          <h1 className="text-2xl md:text-[1.75rem] font-semibold text-ink mt-0.5">
            {user?.firstName ? `${user.firstName} ${user.lastName || ''}` : 'Admin Dashboard'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here is what is happening at Prepzo today.</p>
        </div>
        <div className="flex items-center gap-3">
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            onClick={() => stat.to && router.push(stat.to)}
            className="card p-4 md:p-5 hover:border-primary cursor-pointer group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.tint}`}>
                <stat.icon size={18} />
              </div>
              <ArrowUpRight size={16} className="text-gray-400 group-hover:text-primary transition-colors" />
            </div>
            <p className="text-2xl md:text-3xl font-semibold text-ink">{stat.value}</p>
            <p className="text-sm font-medium text-gray-700 mt-0.5">{stat.label}</p>
            <p className="text-xs mt-1 text-gray-500 flex items-center gap-1">
              <span>{stat.change}</span>
              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-primary underline">View →</span>
            </p>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Quick Actions */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-ink text-lg">Quick Actions</h2>
            <Activity size={16} className="text-gray-400" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {quickActions.map((action, i) => (
              <motion.button
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 + 0.2 }}
                onClick={() => router.push(action.to)}
                className={`flex flex-col items-start gap-2 p-3.5 rounded-xl text-left cursor-pointer ${action.tint}`}
              >
                <action.icon size={20} />
                <span className="text-sm font-semibold leading-tight">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-ink text-lg">Recent Activity</h2>
            <Bell size={16} className="text-gray-400" />
          </div>
          <div className="space-y-3">
            {(dashboardData?.recentActivity || []).length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center">No recent activity found.</p>
            ) : (
              (dashboardData?.recentActivity || []).map((item: any, i: number) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 + 0.1 }}
                  onClick={() => router.push(getActivityRoute(item.type))}
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer group"
                >
                  <div
                    className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${typeColor[item.type as keyof typeof typeColor] || 'bg-primary'}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 leading-relaxed group-hover:text-primary transition-colors">{item.text}</p>
                    <p className="text-xs text-gray-500 mt-0.5 font-medium">{item.time}</p>
                  </div>
                  <ArrowUpRight size={13} className="text-gray-300 opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all" />
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Performance Overview */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-semibold text-ink text-lg">Batch Performance Overview</h2>
            <p className="text-xs text-gray-500 mt-0.5">Average scores across active batches this month</p>
          </div>
          <button 
            onClick={() => router.push('/admin/courses')}
            className="text-sm font-semibold text-primary hover:underline min-h-10 flex items-center gap-1 flex-shrink-0"
          >
            <span>Manage Courses</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
        <div className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
          {(dashboardData?.batchPerformance || []).length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">No batch performance data available yet.</p>
          ) : (
            (dashboardData?.batchPerformance || []).map((b: any, i: number) => (
              <div 
                key={i} 
                onClick={() => router.push('/admin/courses')}
                className="flex items-center gap-4 p-2 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer group"
              >
                <div className="w-28 sm:w-40 flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-700 truncate group-hover:text-primary transition-colors">{b.batch}</p>
                  <p className="text-xs text-gray-500">{b.students} students</p>
                </div>
                <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${b.avg}%` }}
                    transition={{ delay: i * 0.1 + 0.3, duration: 0.7, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ background: b.color }}
                  />
                </div>
                <span className="text-xs font-bold text-gray-600 w-8 text-right">{b.avg}%</span>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
