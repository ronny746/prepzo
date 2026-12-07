"use client";

import { useState } from 'react';
import { Loader2, TicketPercent, X } from 'lucide-react';
import { t } from '@/lib/i18n';

export type AppliedCoupon = { code: string; discount: number; finalAmount: number };

const rupees = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/**
 * Coupon box for course checkout. The server checks the code and returns the
 * price after discount; the same code is sent again when the payment starts,
 * where the server re-checks it (the price shown here is only a preview).
 */
export function CouponField({ courseId, applied, onChange }: { courseId: string; applied: AppliedCoupon | null; onChange: (c: AppliedCoupon | null) => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    const trimmed = code.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError('');
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/v1/payments/coupon/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ courseId, code: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || t('checkout.coupon.invalid'));
        return;
      }
      onChange({ code: data.data.code, discount: data.data.discount, finalAmount: data.data.finalAmount });
      setCode('');
    } catch {
      setError(t('checkout.coupon.failed'));
    } finally {
      setBusy(false);
    }
  };

  if (applied) {
    return (
      <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TicketPercent size={18} className="shrink-0 text-emerald-700" aria-hidden />
          <p className="text-sm text-emerald-900">
            <span className="font-extrabold">{applied.code}</span> {t('checkout.coupon.applied', { amount: rupees(applied.discount) })}
          </p>
        </div>
        <button type="button" onClick={() => onChange(null)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
          <X size={14} aria-hidden /> {t('checkout.coupon.remove')}
        </button>
      </div>
    );
  }

  return (
    <div className="mb-5">
      <label htmlFor={`coupon-${courseId}`} className="mb-1.5 block text-xs font-bold text-gray-600">{t('checkout.coupon.label')}</label>
      <div className="flex gap-2">
        <input
          id={`coupon-${courseId}`}
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } }}
          placeholder={t('checkout.coupon.placeholder')}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `coupon-err-${courseId}` : undefined}
          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-gray-900 placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:border-[#025036] focus:outline-none focus:ring-2 focus:ring-[#025036]/20"
        />
        <button type="button" onClick={apply} disabled={!code.trim() || busy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#025036] px-4 text-sm font-bold text-[#025036] hover:bg-emerald-50 disabled:opacity-50">
          {busy && <Loader2 size={14} className="animate-spin" aria-hidden />} {t('checkout.coupon.apply')}
        </button>
      </div>
      {error && <p id={`coupon-err-${courseId}`} role="alert" className="mt-1.5 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}

export default CouponField;
