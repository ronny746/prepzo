"use client";

import { useCallback, useEffect, useState } from 'react';
import { Clock3, GraduationCap, Mail, Phone, RefreshCw, UserRoundSearch } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/layout/index.jsx';
import { Button } from '@/components/ui/Button';
import { adminAPI } from '@/api/admin';
import { t } from '@/lib/i18n';

type BehaviourLead = {
  _id: string;
  displayName: string;
  email?: string;
  phone?: string;
  lastLoginAt?: string;
  createdAt?: string;
  metadata?: { targetExam?: string; class?: string };
};

type WebsiteLead = {
  _id: string;
  studentName: string;
  parentName?: string;
  mobileNumber: string;
  email?: string;
  studentClass?: string;
  inquiryFor?: string;
  city?: string;
  source?: string;
  createdAt?: string;
};

/** Forms with their own label; a lead added another way shows its source as saved. */
const FORMS = ['free-trial', 'one-on-one'];

const formatDate = (date?: string) => date ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date)) : 'Not available';

export default function LeadsPage() {
  const [leads, setLeads] = useState<BehaviourLead[]>([]);
  const [enquiries, setEnquiries] = useState<WebsiteLead[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    // Apart, so one list still shows when the other fails.
    await Promise.all([
      adminAPI.getLoggedInWithoutCourseLeads()
        .then((response) => setLeads(response.data?.data || []))
        .catch(() => toast.error('Could not load behavioural leads. Please try again.')),
      adminAPI.getLeads()
        .then((response) => setEnquiries(response.data?.data || []))
        .catch(() => toast.error(t('websiteLeads.failed'))),
    ]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader title="Leads" subtitle="Students who signed in but are not enrolled in any course yet." />
      <section className="card overflow-hidden">
        <div className="p-5"><h2 className="font-display text-lg font-semibold text-ink">{t('websiteLeads.title')}</h2><p className="mt-1 text-sm text-surface-500">{t('websiteLeads.body')}</p></div>
        <div className="table-wrapper border-x-0 border-b-0 rounded-none">
          <table className="data-table my-0 border-0 [&_th]:border-0 [&_td]:border-0">
            <thead><tr>{['person', 'wants', 'contact', 'form', 'date'].map((key) => <th key={key}>{t(`websiteLeads.${key}`)}</th>)}</tr></thead>
            <tbody>
              {enquiries.map((lead) => <tr key={lead._id}>
                <td><div className="font-semibold text-ink">{lead.studentName}</div>{lead.parentName && <div className="text-xs text-surface-500">{t('websiteLeads.parent', { name: lead.parentName })}</div>}</td>
                <td><div>{lead.inquiryFor}</div><div className="text-xs text-surface-500">{[lead.studentClass, lead.city].filter(Boolean).join(' · ')}</div></td>
                <td><div className="space-y-1 text-sm"><a href={`tel:${lead.mobileNumber}`} className="flex items-center gap-1.5 hover:text-primary"><Phone size={13} />{lead.mobileNumber}</a>{lead.email && <a href={`mailto:${encodeURIComponent(lead.email)}`} className="flex items-center gap-1.5 hover:text-primary"><Mail size={13} />{lead.email}</a>}</div></td>
                <td><span className="badge badge-success">{lead.source && FORMS.includes(lead.source) ? t(`websiteLeads.sources.${lead.source}`) : lead.source}</span></td>
                <td className="text-sm">{formatDate(lead.createdAt)}</td>
              </tr>)}
              {!enquiries.length && <tr><td colSpan={5} className="py-10 text-center">{loading ? <p className="text-sm text-surface-500">{t('websiteLeads.loading')}</p> : <><p className="font-medium text-ink">{t('websiteLeads.empty')}</p><p className="mt-1 text-sm text-surface-500">{t('websiteLeads.emptyBody')}</p></>}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-[1fr_auto] card p-5">
        <div className="flex gap-3">
          <div className="mt-0.5 rounded-xl bg-amber-50 p-3 text-accent-700"><UserRoundSearch size={22} /></div>
          <div>
            <p className="text-sm font-semibold text-ink">Intent-based follow-up queue</p>
            <p className="mt-1 max-w-2xl text-sm text-surface-500">Only active student accounts with a successful sign-in are shown. The lead disappears automatically after the student is assigned to a course batch.</p>
          </div>
        </div>
        <div className="self-center rounded-lg bg-primary px-4 py-3 text-center text-white">
          <p className="text-2xl font-bold">{loading ? '—' : leads.length}</p><p className="text-xs text-white/70">Awaiting enrollment</p>
        </div>
      </section>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-4 p-5">
          <div><h2 className="font-display text-lg font-semibold text-ink">Logged in, no course</h2><p className="mt-1 text-sm text-surface-500">Use the contact details to help the student select and enroll in the right course.</p></div>
          <Button variant="outline" size="sm" icon={RefreshCw} loading={loading} onClick={() => void load()}>Refresh</Button>
        </div>
        <div className="table-wrapper border-x-0 border-b-0 rounded-none">
          <table className="data-table my-0 border-0 [&_th]:border-0 [&_td]:border-0">
            <thead><tr><th>Student</th><th>Goal / class</th><th>Contact</th><th>Last sign-in</th><th>State</th></tr></thead>
            <tbody>
              {leads.map(lead => <tr key={lead._id}>
                <td><div className="font-semibold text-ink">{lead.displayName}</div><div className="text-xs text-surface-500">Account created {formatDate(lead.createdAt)}</div></td>
                <td><div>{lead.metadata?.targetExam || 'Goal not set'}</div><div className="text-xs text-surface-500">{lead.metadata?.class ? `Class ${lead.metadata.class}` : 'Class not set'}</div></td>
                <td><div className="space-y-1 text-sm">{lead.phone && <div className="flex items-center gap-1.5"><Phone size={13} />{lead.phone}</div>}{lead.email && <div className="flex items-center gap-1.5"><Mail size={13} />{lead.email}</div>}</div></td>
                <td><div className="flex items-center gap-1.5 text-sm"><Clock3 size={14} />{formatDate(lead.lastLoginAt)}</div></td>
                <td><span className="badge badge-warning">Needs course</span></td>
              </tr>)}
              {!loading && !leads.length && <tr><td colSpan={5} className="py-14 text-center"><GraduationCap className="mx-auto mb-3 text-surface-300" size={28} /><p className="font-medium text-ink">No behavioural leads right now</p><p className="mt-1 text-sm text-surface-500">Students will appear here after signing in without an enrollment.</p></td></tr>}
              {loading && <tr><td colSpan={5} className="py-14 text-center text-sm text-surface-500">Loading leads…</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
