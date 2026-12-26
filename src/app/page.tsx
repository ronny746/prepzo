"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleCheck, Menu, X } from "lucide-react";
import { useState } from "react";
import { HomeBanners } from "@/components/home/HomeBanners";
import { HomeCourses } from "@/components/home/HomeCourses";
import { LoginModal } from "@/components/LoginModal";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

const NAV = [
  ["#courses", "home.nav.courses"],
  ["#how-it-works", "home.nav.how"],
  ["#for-everyone", "home.nav.everyone"],
] as const;
const STEPS = ["learn", "practice", "improve"] as const;
const POINTS = ["material", "reports", "portals"] as const;
const AUDIENCE = [
  ["students", "/prepzo-student-success.webp"],
  ["parents", "/prepzo-parent-progress.webp"],
  ["educators", "/prepzo-live-class.webp"],
] as const;

const H2 = "text-balance font-display text-3xl font-extrabold leading-tight tracking-tight text-[#004933] sm:text-4xl";
const PRIMARY = "inline-flex min-h-12 items-center gap-2 rounded-full bg-[#005c42] px-6 font-bold text-white transition-colors hover:bg-[#004933] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a400]";

/** Public home page: what is on sale first, then how Prepzo works. */
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    // `clip`, not `hidden`: a hidden overflow would stop the header from sticking.
    <main className="min-h-screen overflow-x-clip bg-[#f7faf7] text-[#004933] selection:bg-[#ffc53d] selection:text-[#2b1d00]">
      <header className="sticky top-0 z-50 border-b border-[#005c42]/10 bg-[#f7faf7]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-8">
          <Link href="/" className="inline-flex items-center py-1" aria-label={t("home.nav.home")}>
            <span className="sm:hidden"><PrepzoLogo variant="dark" size="md" /></span>
            <span className="hidden sm:block"><PrepzoLogo variant="dark" size="lg" /></span>
          </Link>
          <nav className="hidden items-center gap-8 text-[15px] font-bold text-[#266651] md:flex">
            {NAV.map(([href, label]) => <a key={href} href={href} className="py-2 underline-offset-8 hover:text-[#004933] hover:underline">{t(label)}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setLoginOpen(true)} className="min-h-11 whitespace-nowrap rounded-full bg-[#005c42] px-4 text-sm font-bold text-white transition-colors hover:bg-[#004933] sm:px-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a400]">{t("home.nav.signIn")}</button>
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t("home.nav.menu")} className="grid h-11 w-11 place-items-center rounded-xl text-[#005c42] hover:bg-[#e7f3ec] md:hidden">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
        {menuOpen && (
          <nav className="border-t border-[#005c42]/10 px-5 py-3 md:hidden">
            {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center font-bold text-[#266651]">{t(label)}</a>)}
          </nav>
        )}
      </header>

      <section className="mx-auto grid max-w-7xl gap-8 pb-10 pt-9 sm:pt-12 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:gap-14 lg:px-8 lg:pb-20 lg:pt-16">
        <div className="px-5 sm:px-8 lg:px-0">
          <h1 className="text-balance font-display text-[2.5rem] font-extrabold leading-[1.05] tracking-[-.035em] sm:text-6xl">{t("home.hero.title")}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-[#3f6b59]">{t("home.hero.body")}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#courses" className={PRIMARY}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={18} /></a>
            <button type="button" onClick={() => setLoginOpen(true)} className="min-h-12 rounded-full border border-[#005c42]/30 bg-white px-6 font-bold text-[#005c42] transition-colors hover:border-[#005c42] hover:bg-[#f0f8f3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a400]">{t("home.hero.start")}</button>
          </div>
        </div>
        <div className="min-w-0"><HomeBanners /></div>
      </section>

      <HomeCourses />

      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <Image src="/prepzo-learning-mentor.webp" alt={t("home.how.photoAlt")} width={1100} height={733} className="aspect-[4/3] w-full rounded-3xl object-cover" />
          <div>
            <h2 className={H2}>{t("home.how.title")}</h2>
            <dl className="mt-7 divide-y divide-[#005c42]/15">
              {STEPS.map((step) => (
                <div key={step} className="grid gap-1 py-5 sm:grid-cols-[8.5rem_1fr] sm:gap-4">
                  <dt className="font-display text-xl font-extrabold text-[#005c42]">{t(`home.how.${step}.title`)}</dt>
                  <dd className="leading-7 text-[#3f6b59]">{t(`home.how.${step}.body`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="for-everyone" className="scroll-mt-20 bg-[#eaf5ee] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 className={`${H2} max-w-2xl`}>{t("home.everyone.title")}</h2>
          <ul className="mt-6 flex flex-col gap-3 font-bold text-[#005c42] lg:flex-row lg:flex-wrap lg:gap-x-8">
            {POINTS.map((point) => <li key={point} className="flex gap-2.5"><CircleCheck aria-hidden="true" className="mt-0.5 shrink-0" size={20} />{t(`home.everyone.points.${point}`)}</li>)}
          </ul>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6">
            {AUDIENCE.map(([who, photo]) => (
              <article key={who}>
                <Image src={photo} alt={t(`home.everyone.${who}.photoAlt`)} width={1100} height={733} className="aspect-[4/3] w-full rounded-2xl object-cover object-[50%_25%]" />
                <h3 className="mt-5 font-display text-xl font-extrabold text-[#004933]">{t(`home.everyone.${who}.title`)}</h3>
                <p className="mt-2 leading-7 text-[#3f6b59]">{t(`home.everyone.${who}.body`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="start" className="scroll-mt-20 bg-[#004933] py-16 text-white sm:py-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-balance font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t("home.start.title")}</h2>
            <p className="mt-4 max-w-xl leading-7 text-[#cfe6da]">{t("home.start.body")}</p>
          </div>
          <a href="#courses" className="inline-flex min-h-12 shrink-0 items-center gap-2 self-start rounded-full bg-[#ffc53d] px-7 font-bold text-[#2b1d00] transition-colors hover:bg-[#ffd569] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white lg:self-auto">{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={18} /></a>
        </div>
      </section>

      <footer className="border-t border-[#005c42]/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-md">
              <PrepzoLogo variant="dark" size="md" />
              <p className="mt-3 text-xs leading-5 text-[#477663]">
                {t("home.footer.address")}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-[#005c42]">
                <a href="tel:+919311623522" className="hover:underline">+91 93116 23522</a>
                <a href="tel:+918796339455" className="hover:underline">+91 87963 39455</a>
                <a href="mailto:contact@prepzo.com" className="hover:underline">contact@prepzo.com</a>
              </div>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-[#005c42]">
              <Link href="/contact" className="hover:underline">{t("home.footer.contact")}</Link>
              <Link href="/privacy-policy" className="hover:underline">{t("home.footer.privacy")}</Link>
              <Link href="/terms-conditions" className="hover:underline">{t("home.footer.terms")}</Link>
              <Link href="/refund-cancellation" className="hover:underline">{t("home.footer.refund")}</Link>
            </nav>
          </div>
          <div className="border-t border-[#005c42]/10 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#477663]">
            <span>{t("home.footer.copyright")}</span>
            <span>{t("home.footer.city")}</span>
          </div>
        </div>
      </footer>
      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />
    </main>
  );
}
