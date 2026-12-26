"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, Phone, GraduationCap, Video, FileText, MessageSquare, Star } from 'lucide-react';
import Image from 'next/image';
import PrepzoLogo from '@/components/PrepzoLogo';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

const features = [
  { icon: Video, text: "Conduct live classes & sessions" },
  { icon: FileText, text: "Upload study materials & DPPs" },
  { icon: MessageSquare, text: "Answer doubts & engage students" },
  { icon: Star, text: "Track student performance & results" },
];

export default function TeacherLogin() {
  const [email, setEmail] = useState('');
  const [authMethod, setAuthMethod] = useState<'email' | 'mobile'>('email');
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { toast.error(`Please enter your ${authMethod === 'email' ? 'email address' : 'mobile number'}`); return; }
    if (authMethod === 'mobile' && email.replace(/\D/g, '').slice(-10).length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const mobile = email.replace(/\D/g, '').slice(-10);
      const res = await fetch(authMethod === 'email' ? '/api/v1/auth/email/request-otp' : '/api/v1/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authMethod === 'email' ? { email, role: 'teacher' } : { phone: mobile, role: 'teacher' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to send OTP');
      
      toast.success(`OTP sent to your ${authMethod === 'email' ? 'email' : 'registered mobile number'}!`);
      setShowOtpInput(true);
    } catch (error: any) {
      toast.error(error.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) { toast.error('Please enter the OTP'); return; }
    setLoading(true);
    try {
      const mobile = email.replace(/\D/g, '').slice(-10);
      const res = await fetch(authMethod === 'email' ? '/api/v1/auth/email/verify-otp' : '/api/v1/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authMethod === 'email' ? { email, otp, role: 'teacher' } : { phone: mobile, otp, role: 'teacher' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      const payload = data.data || data;
      const { tokens, user, token } = payload;
      
      if (tokens?.access) localStorage.setItem('token', tokens.access.token);
      else if (token) localStorage.setItem('token', token);
      
      if (user) localStorage.setItem('user', JSON.stringify(user));
      
      toast.success('Welcome back, Teacher!');
      
      if (user && ['teacher', 'TEACHER'].includes(user.role)) {
        router.push('/teacher/dashboard');
      } else {
        toast.error('Unauthorized: Teacher access only.');
        localStorage.clear();
      }
    } catch (error: any) {
      toast.error(error.message || 'Invalid OTP');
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
            Teacher Portal System
          </p>
        </div>

        {/* Center Content */}
        <div>
          <h1 className="text-4xl font-semibold text-ink leading-tight mb-4">
            Empower Your<br />
            <span className="text-primary-700">Students</span> Today
          </h1>
          <p className="text-gray-700 text-base leading-relaxed mb-8 max-w-sm">
            Your complete teaching toolkit — live classes, materials, assignments, doubts, and performance insights.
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

        <div>
          <p className="text-gray-600 text-xs">© 2026 Prepzo. All rights reserved.</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <div className="flex lg:hidden items-center gap-3 mb-8">
            <PrepzoLogo variant="dark" size="md" tagline="TEACHER PORTAL" />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl md:text-[1.75rem] font-semibold text-ink">Teacher Sign In</h2>
            <p className="text-gray-500 text-sm mt-1">Enter your credentials to access the teacher dashboard</p>
          </div>

          <form onSubmit={showOtpInput ? handleVerifyOtp : handleSendOtp} className="space-y-5">
            {/* Email */}
            {!showOtpInput && (
              <div>
                <div className="mb-3 grid grid-cols-2 rounded-xl bg-gray-100 p-1" role="group" aria-label="Choose sign-in method">
                  <button type="button" onClick={() => { setAuthMethod('email'); setEmail(''); }} className={`min-h-10 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${authMethod === 'email' ? 'bg-white text-primary-700 ' : 'text-gray-500 hover:text-gray-700'}`}>Email OTP</button>
                  <button type="button" onClick={() => { setAuthMethod('mobile'); setEmail(''); }} className={`min-h-10 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${authMethod === 'mobile' ? 'bg-white text-primary-700 ' : 'text-gray-500 hover:text-gray-700'}`}>Mobile OTP</button>
                </div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{authMethod === 'email' ? 'Email address' : 'Registered mobile number'}</label>
                <div className="relative">
                  {authMethod === 'email' ? <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" /> : <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />}
                  <input
                    type={authMethod === 'email' ? 'email' : 'tel'}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={authMethod === 'email' ? 'teacher@prepzo.com' : '9876543210'}
                    inputMode={authMethod === 'email' ? 'email' : 'numeric'}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:border-primary-500 transition-all text-sm font-medium"
                    required
                  />
                </div>
              </div>
            )}

            {/* OTP */}
            {showOtpInput && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Enter OTP</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:border-primary-500 transition-all text-sm font-medium text-center"
                    required
                  />
                </div>
                <button 
                  type="button" 
                  onClick={() => setShowOtpInput(false)}
                  className="min-h-10 text-sm text-primary-700 hover:underline"
                >
                  Change {authMethod === 'email' ? 'email' : 'mobile number'}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm transition-all bg-primary hover:bg-primary-700 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {showOtpInput ? 'Verifying...' : 'Sending OTP...'}
                </>
              ) : (
                <>
                  <GraduationCap size={16} />
                  {showOtpInput ? 'Sign In to Teacher Portal' : 'Request OTP'}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-primary-50 border border-primary-100">
            <p className="text-xs text-primary-700 font-medium text-center">This portal is exclusively for Prepzo faculty members.</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
