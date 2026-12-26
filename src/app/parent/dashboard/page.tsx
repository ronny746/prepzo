"use client";

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/index.jsx';
import { Card, Avatar } from '@/components/ui/index.jsx';
import { Users, LineChart, ArrowRight, Phone, BookOpen, FileCheck, AlertCircle, CalendarDays, BellRing } from 'lucide-react';
import Link from 'next/link';
import { parentAPI } from '@/api/parent';

export default function ParentDashboard() {
  const [user, setUser] = useState<any>(null);
  const [childrenList, setChildrenList] = useState<any[]>([]);
  const [attendanceAlerts, setAttendanceAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      setUser(JSON.parse(stored));
    }
    
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/users/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await res.json();
        if (result.success && result.data?.childrenIds) {
          setChildrenList(result.data.childrenIds);
        }
      } catch (err) {
        console.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
    parentAPI.getNotifications()
      .then(response => setAttendanceAlerts((response.data?.data || response.data || []).filter((item: any) => item.metadata?.entityType?.startsWith('attendance_')).slice(0, 3)))
      .catch(() => undefined);

    parentAPI.getFees()
      .then(res => {
        const fees = res?.data?.data || [];
        const urgent = fees.flatMap((d: any) => (d.installments || []).map((i: any) => ({
          ...i,
          courseName: d.courseId?.name,
          courseId: d.courseId?._id || d.courseId,
          childName: d.studentId?.firstName
        }))).filter((i: any) => i.status !== 'PAID')
        .sort((a: any, b: any) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0];
        setUrgentPayment(urgent || null);
      })
      .catch(() => undefined);
  }, []);

  const [urgentPayment, setUrgentPayment] = useState<any>(null);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <PageHeader
        title={`Welcome, ${user?.firstName || 'Parent'}!`}
        subtitle="Overview of your children's academic progress"
      />

      {urgentPayment && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold shrink-0">
              <BellRing size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                  Fee Due Reminder
                </span>
                <span className="text-xs font-bold text-gray-800">
                  {urgentPayment.childName ? `${urgentPayment.childName}'s ` : ''}Installment #{urgentPayment.installmentNumber} for {urgentPayment.courseName || 'Course'}
                </span>
              </div>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">
                ₹{Number(urgentPayment.amount || 0).toLocaleString()} due by {new Date(urgentPayment.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </p>
            </div>
          </div>
          <Link
            href={`/checkout/${urgentPayment.courseId}`}
            className="min-h-10 px-4 py-2 bg-primary hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center gap-1.5 shrink-0"
          >
            <span>Pay Installment</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}


      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Performance Card */}
        <Card className="p-6 flex flex-col justify-between bg-white border border-gray-200 group">
          <div>
            <div className="w-12 h-12 bg-primary-100 text-primary-700 rounded-2xl flex items-center justify-center mb-5">
              <LineChart size={24} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Performance & Exams</h3>
            <p className="text-gray-500 text-sm leading-relaxed">Track your children's exam scores, mock tests, and view detailed analytical reports.</p>
          </div>
          <Link href="/parent/exams" className="mt-6 flex min-h-10 items-center text-primary-700 font-semibold hover:text-primary-800 transition-colors">
            View Analytics <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </Card>
        <Card className="p-6 flex flex-col justify-between bg-white border border-gray-200 group">
          <div>
            <div className="w-12 h-12 bg-accent-100 text-accent-700 rounded-2xl flex items-center justify-center mb-5"><CalendarDays size={24} /></div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Attendance & class alerts</h3>
            <p className="text-gray-500 text-sm leading-relaxed">View every class, course, subject and teacher record. You will also see late and absent attendance alerts here.</p>
            {attendanceAlerts.length > 0 && <p className="mt-3 text-xs font-semibold text-amber-800 flex items-center gap-1.5"><BellRing size={14} /> {attendanceAlerts.length} recent attendance alert{attendanceAlerts.length > 1 ? 's' : ''}</p>}
          </div>
          <Link href="/parent/attendance" className="mt-6 flex min-h-10 items-center text-accent-700 font-semibold hover:text-accent-800 transition-colors">View attendance <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" /></Link>
        </Card>
      </div>

      <div className="mt-10">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-xl font-bold text-gray-900">Linked Students</h2>
          <span className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full font-medium">{childrenList.length}</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : childrenList.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-12 text-center bg-gray-50/50 border-dashed border-2">
            <div className="w-16 h-16 bg-gray-100 text-gray-500 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">No Students Linked</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              You haven't been linked to any student yet. Please contact the school administration to map your children to this account.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {childrenList.map((child: any, idx: number) => (
              <Card key={child._id || idx} className="overflow-hidden border border-gray-200 bg-white">
                <div className="p-6 border-b border-gray-100 flex items-center gap-4">
                  <Avatar src={child.profilePictureUrl} fallback={child.firstName?.charAt(0) || '?'} size="lg" className="border bg-primary-100 text-primary-700" />
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-gray-900 leading-tight">{child.firstName} {child.lastName}</h3>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
                      <Phone size={14} className="text-gray-500" />
                      {child.phone || 'N/A'}
                    </div>
                  </div>
                </div>
                <div className="p-5 space-y-3 ">
                  <div className="flex justify-between items-center text-sm bg-white p-3 rounded-xl border border-gray-100">
                    <span className="text-gray-500 flex items-center gap-2 font-medium">
                      <BookOpen size={16} className="text-gray-500" /> Class
                    </span>
                    <span className="font-bold text-gray-800">
                      {child.metadata?.class || 'N/A'} {child.metadata?.section ? `- ${child.metadata.section}` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm bg-white p-3 rounded-xl border border-gray-100">
                    <span className="text-gray-500 flex items-center gap-2 font-medium">
                      <FileCheck size={16} className="text-gray-500" /> Roll No
                    </span>
                    <span className="font-bold text-gray-800">
                      {child.metadata?.rollNo || 'N/A'}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
