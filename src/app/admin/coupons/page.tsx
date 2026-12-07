"use client";

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2, Plus, TicketPercent } from 'lucide-react';
import { adminAPI } from '@/api/index.js';
import { t } from '@/lib/i18n';

type Coupon = { _id: string; code: string; discountType: 'PERCENT' | 'FLAT'; value: number; isActive: boolean; usedCount: number; maxUses: number | null };

const apiError = (e: unknown, fallback: string) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

/** Admin list of checkout coupons: create a code and turn codes on or off. */
export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState({ code: '', discountType: 'PERCENT' as 'PERCENT' | 'FLAT', value: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    adminAPI.getCoupons()
      .then((res: { data?: { data?: Coupon[] } }) => setCoupons(res.data?.data || []))
      .catch(() => toast.error(t('admin.coupons.loadFailed')))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!form.code.trim() || !Number(form.value) || saving) return;
    setSaving(true);
    try {
      await adminAPI.createCoupon({ code: form.code.trim(), discountType: form.discountType, value: Number(form.value) });
      toast.success(t('admin.coupons.created'));
      setForm({ code: '', discountType: 'PERCENT', value: '' });
      load();
    } catch (e) {
      toast.error(apiError(e, t('admin.coupons.saveFailed')));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: Coupon) => {
    setBusyId(c._id);
    try {
      await adminAPI.setCouponActive(c._id, !c.isActive);
      setCoupons((list) => list.map((x) => (x._id === c._id ? { ...x, isActive: !c.isActive } : x)));
      toast.success(t('admin.coupons.updated'));
    } catch (e) {
      toast.error(apiError(e, t('admin.coupons.saveFailed')));
    } finally {
      setBusyId(null);
    }
  };

  const input = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-[#025036] focus:outline-none focus:ring-2 focus:ring-[#025036]/20';

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900"><TicketPercent className="text-[#025036]" aria-hidden /> {t('admin.coupons.heading')}</h1>
        <p className="mt-1 text-sm text-slate-500">{t('admin.coupons.description')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-bold text-slate-600">{t('admin.coupons.code')}
          <input className={`${input} mt-1 block w-48 uppercase`} value={form.code} maxLength={40} placeholder={t('admin.coupons.codePlaceholder')}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') }))} />
        </label>
        <label className="text-xs font-bold text-slate-600">{t('admin.coupons.type')}
          <select className={`${input} mt-1 block`} value={form.discountType} onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value as 'PERCENT' | 'FLAT' }))}>
            <option value="PERCENT">{t('admin.coupons.percent')}</option>
            <option value="FLAT">{t('admin.coupons.flat')}</option>
          </select>
        </label>
        <label className="text-xs font-bold text-slate-600">{t('admin.coupons.value')}
          <input className={`${input} mt-1 block w-28`} type="number" min={1} max={form.discountType === 'PERCENT' ? 100 : undefined} value={form.value}
            onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
        </label>
        <button onClick={create} disabled={saving || !form.code.trim() || !Number(form.value)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#025036] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#03643f] disabled:opacity-50">
          {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Plus size={15} aria-hidden />} {t('admin.coupons.create')}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">{t('admin.coupons.code')}</th><th className="px-4 py-3">{t('admin.coupons.type')}</th><th className="px-4 py-3">{t('admin.coupons.uses')}</th><th className="px-4 py-3">{t('admin.coupons.status')}</th><th className="px-4 py-3" /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="px-4 py-8 text-center"><Loader2 className="mx-auto animate-spin text-[#025036]" aria-hidden /></td></tr>}
            {!loading && coupons.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">{t('admin.coupons.empty')}</td></tr>}
            {coupons.map((c) => (
              <tr key={c._id} className="border-t border-slate-100">
                <td className="px-4 py-3"><span className="font-mono font-bold text-slate-900">{c.code}</span><span className="block text-[11px] text-slate-400">{t('admin.coupons.allCourses')}</span></td>
                <td className="px-4 py-3 font-semibold text-slate-700">{c.discountType === 'PERCENT' ? `${c.value}${t('admin.coupons.percent')}` : `₹${c.value}${t('admin.coupons.flat').replace('₹', '')}`}</td>
                <td className="px-4 py-3 tabular-nums text-slate-700">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{c.isActive ? t('admin.coupons.active') : t('admin.coupons.inactive')}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggle(c)} disabled={busyId === c._id} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    {c.isActive ? t('admin.coupons.turnOff') : t('admin.coupons.turnOn')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
