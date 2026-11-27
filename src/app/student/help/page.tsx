"use client";

import { useEffect, useState } from 'react';
import { Phone, MessageCircle, Mail, Globe, LifeBuoy, ArrowUpRight, Loader2 } from 'lucide-react';
import { publicAPI } from '@/api/publicAPI';
import { t } from '@/lib/i18n';

type SupportContact = { phone: string; email: string; website: string; whatsapp: string };

const EMPTY: SupportContact = { phone: '', email: '', website: '', whatsapp: '' };

/**
 * Student Help & Support page (layout ported from ARKE).
 * Prepzo: contacts are admin-managed (Admin > Settings > Support contact,
 * served as `supportContact` by /public-settings), the same source the app
 * uses, so nothing is hardcoded here. Empty fields are hidden.
 */
export default function StudentHelpPage() {
  const [contact, setContact] = useState<SupportContact>(EMPTY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicAPI
      .getPublicSettings()
      .then((res: { data?: { data?: { supportContact?: Partial<SupportContact> } } }) => {
        const c = res?.data?.data?.supportContact || {};
        setContact({
          phone: String(c.phone || '').trim(),
          email: String(c.email || '').trim(),
          website: String(c.website || '').trim(),
          whatsapp: String(c.whatsapp || '').trim(),
        });
      })
      .catch(() => setContact(EMPTY))
      .finally(() => setLoading(false));
  }, []);

  // Dialers want digits only; wa.me needs the country code without '+'.
  const dial = contact.phone.replace(/[\s\-()]/g, '');
  const waDigits = contact.whatsapp.replace(/\D/g, '');
  const websiteUrl = /^https?:\/\//i.test(contact.website) ? contact.website : `https://${contact.website}`;

  const channels = [
    contact.phone && {
      icon: Phone,
      title: t('student.help.call'),
      detail: contact.phone,
      href: `tel:${dial}`,
      color: '#0284C7',
      bg: '#E0F2FE',
    },
    waDigits && {
      icon: MessageCircle,
      title: t('student.help.whatsapp'),
      detail: contact.whatsapp,
      href: `https://wa.me/${waDigits}?text=${encodeURIComponent(t('student.help.whatsappGreeting'))}`,
      color: '#16A34A',
      bg: '#DCFCE7',
      external: true,
    },
    contact.email && {
      icon: Mail,
      title: t('student.help.email'),
      detail: contact.email,
      href: `mailto:${contact.email}?subject=${encodeURIComponent(t('student.help.emailSubject'))}`,
      color: '#EA580C',
      bg: '#FFEDD5',
    },
    contact.website && {
      icon: Globe,
      title: t('student.help.website'),
      detail: contact.website,
      href: websiteUrl,
      color: '#005C42',
      bg: '#DCE9E1',
      external: true,
    },
  ].filter(Boolean) as { icon: typeof Phone; title: string; detail: string; href: string; color: string; bg: string; external?: boolean }[];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#005C42] to-[#025036] text-white p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-2">
          <LifeBuoy size={26} />
          <h1 className="text-xl sm:text-2xl font-bold">{t('student.help.title')}</h1>
        </div>
        <p className="text-sm text-emerald-100 max-w-xl">{t('student.help.intro')}</p>
        {contact.phone && (
          <a
            href={`tel:${dial}`}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white text-[#005C42] px-5 py-3 font-bold text-base sm:text-lg hover:bg-emerald-50 transition-colors"
          >
            <Phone size={18} /> {contact.phone}
          </a>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-8 text-gray-400">
          <Loader2 className="animate-spin" size={24} aria-label={t('student.help.loading')} />
        </div>
      ) : channels.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600">{t('student.help.unavailable')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {channels.map(({ icon: Icon, title, detail, href, color, bg, external }) => (
            <a
              key={title}
              href={href}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 hover:border-gray-300 hover:shadow-sm transition-all"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: bg, color }}>
                <Icon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-gray-900 text-sm sm:text-base">{title}</span>
                <span className="block truncate text-sm text-gray-500">{detail}</span>
              </span>
              <ArrowUpRight size={18} className="text-gray-400 group-hover:text-gray-700 shrink-0" />
            </a>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 text-sm text-gray-600 space-y-2">
        <h2 className="font-semibold text-gray-900 text-base">{t('student.help.paymentTitle')}</h2>
        <p>{t('student.help.paymentBody')}</p>
      </div>
    </div>
  );
}
