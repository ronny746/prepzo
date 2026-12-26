"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Shield, BookOpen, Users, BarChart2, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import PrepzoLogo from '@/components/PrepzoLogo';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { t } from '@/lib/i18n';

const features = [
  { icon: Users, text: t("admin.login.featureStudents") },
  { icon: BookOpen, text: "Full curriculum & batch control" },
  { icon: BarChart2, text: "Real-time analytics & reports" },
  { icon: CheckCircle, text: "Exams, results & question banks" },
];

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const saveAdminSession = (data: Record<string, unknown>) => {
      const payload = (data.data || data) as { tokens?: { access?: { token?: string } }; user?: { role?: string }; token?: string };
      const { tokens, user, token } = payload;

      if (tokens?.access?.token) localStorage.setItem('token', tokens.access.token);
      else if (token) localStorage.setItem('token', token);
      if (user) localStorage.setItem('user', JSON.stringify(user));

      if (user?.role === 'admin') {
        toast.success('Welcome back, Admin!');
        router.push('/admin/dashboard');
      } else {
        toast.error('Unauthorized: Admin access only.');
        localStorage.clear();
      }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { toast.error('Enter your admin email address.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/email/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), role: 'admin' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'OTP could not be sent.');
      setShowOtpInput(true);
      toast.success('OTP has been sent to your email.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'OTP could not be sent.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) { toast.error('Enter the 6-digit OTP.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/email/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), role: 'admin' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'OTP verification failed.');
      saveAdminSession(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white">
      {/* Left Panel */}
      <div
        className="hidden lg:flex lg:w-[52%] flex-col justify-between gap-10 p-12 bg-primary-100"
      >

        {/* Logo */}
        <div>
          <PrepzoLogo size="xl" variant="dark" />
          <p className="text-primary-700 text-sm font-semibold mt-2">
            Admin Management Portal
          </p>
        </div>

        {/* Center Content */}
        <div>
          <h1 className="text-4xl font-semibold text-ink leading-tight mb-4">
            Manage Your<br />
            <span className="text-primary-700">Institution</span> Smartly
          </h1>
          <p className="text-gray-700 text-base leading-relaxed mb-8 max-w-sm">
            Complete control over academics, students, faculty, exams, and analytics — all in one powerful dashboard.
          </p>

          <div className="space-y-3">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 + 0.3 }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-white">
                  <f.icon size={15} className="text-primary-700" />
                </div>
                <span className="text-ink text-sm">{f.text}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer Quote */}
        <div>
          <p className="text-gray-600 text-xs">© 2026 Prepzo. All rights reserved.</p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8">
            <PrepzoLogo variant="dark" size="md" tagline="ADMIN PORTAL" />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl md:text-[1.75rem] font-semibold text-ink">Admin Sign In</h2>
            <p className="text-gray-500 text-sm mt-1">Use your registered email to receive a secure OTP</p>
          </div>

          <form noValidate onSubmit={showOtpInput ? handleVerifyOtp : handleSendOtp} className="space-y-5">
            {!showOtpInput ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="prepzo333@gmail.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:border-primary-500 transition-all text-sm font-medium"
                    required
                  />
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <label className="block text-sm font-medium text-gray-700">Email OTP</label>
                  <button type="button" onClick={() => { setShowOtpInput(false); setOtp(''); }} className="min-h-10 text-sm font-semibold text-primary-700 hover:underline">Change email</button>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:border-primary-500 transition-all text-sm font-medium "
                    required
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">Code sent to <span className="font-semibold text-gray-700">{email}</span></p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm transition-all bg-primary hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {showOtpInput ? 'Verifying OTP...' : 'Sending OTP...'}
                </>
              ) : (
                <>
                  <Shield size={16} />
                  {showOtpInput ? 'Verify OTP & Sign In' : 'Send Email OTP'}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-primary-50 border border-primary-100">
            <p className="text-xs text-primary-700 font-medium text-center">This portal is for authorized administrators only. Unauthorized access is prohibited.</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
