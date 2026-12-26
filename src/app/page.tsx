"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { HomeBanners } from "@/components/home/HomeBanners";
import { HomeCourses } from "@/components/home/HomeCourses";
import { LoginModal } from "@/components/LoginModal";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

const NAV = [
  ["#courses", "home.nav.courses"],
  ["#inside", "home.nav.inside"],
  ["#for-everyone", "home.nav.everyone"],
] as const;
/** Real screens of the app, with what a student does on each. */
const SCREENS = [
  ["notes", "/prepzo-app-study-notes.webp"],
  ["tests", "/prepzo-app-practice-tests.webp"],
] as const;
const AUDIENCE = [
  ["parents", "/prepzo-parent-progress.webp"],
  ["educators", "/prepzo-live-class.webp"],
] as const;

const H2 = "text-balance font-display text-[2.5rem] font-bold leading-none tracking-[-.015em] sm:text-6xl";
const GOLD = "inline-flex min-h-[3.25rem] items-center gap-2 rounded-xl bg-[#ffc53d] px-6 text-lg font-semibold text-[#2b1d00] transition-colors hover:bg-[#ffd569] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/** Public home page: what is on sale first, then what is inside. */
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // Other pages, and an expired session, send people to /?login=true.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("login") !== "true") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setLoginOpen(true);
  }, []);

  const closeLogin = () => {
    setLoginOpen(false);
    // Without this, a refresh would open the box again.
    if (window.location.search.includes("login=true")) window.history.replaceState(null, "", "/");
  };

  return (
    // `clip`, not `hidden`: a hidden overflow would stop the header from sticking.
    <main className="min-h-screen overflow-x-clip bg-white text-[#0c3a2b] selection:bg-[#ffc53d] selection:text-[#2b1d00]">
      <header className="sticky top-0 z-50 bg-[#00382a] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-8">
          <Link href="/" className="inline-flex items-center py-1" aria-label={t("home.nav.home")}>
            <span className="sm:hidden"><PrepzoLogo variant="light" size="md" /></span>
            <span className="hidden sm:block"><PrepzoLogo variant="light" size="lg" /></span>
          </Link>
          <nav className="hidden items-center gap-9 font-medium text-[#d9ebe2] md:flex">
            {NAV.map(([href, label]) => <a key={href} href={href} className="py-2 decoration-[#ffc53d] decoration-2 underline-offset-8 hover:text-white hover:underline">{t(label)}</a>)}
          </nav>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setLoginOpen(true)} className="min-h-11 whitespace-nowrap rounded-xl bg-white px-4 font-semibold text-[#00382a] transition-colors hover:bg-[#ffe7a8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc53d] sm:px-5">{t("home.nav.signIn")}</button>
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t("home.nav.menu")} className="grid h-11 w-11 place-items-center rounded-xl text-white hover:bg-white/10 md:hidden">{menuOpen ? <X size={24} /> : <Menu size={24} />}</button>
          </div>
        </div>
        {menuOpen && (
          <nav className="border-t border-white/15 px-5 py-3 md:hidden">
            {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="flex min-h-12 items-center text-lg font-medium">{t(label)}</a>)}
          </nav>
        )}
      </header>

      <section className="bg-[#00382a] text-white">
        <div className="mx-auto grid max-w-7xl gap-9 pb-8 pt-8 sm:pt-12 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-14 lg:px-8 lg:pb-20 lg:pt-14">
          <div className="px-5 sm:px-8 lg:px-0">
            <h1 className="text-balance font-display text-[3.25rem] font-bold leading-[.95] tracking-[-.02em] sm:text-7xl xl:text-[5.25rem]">{t("home.hero.title")}</h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-8 text-[#cfe6da]">{t("home.hero.body")}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="#courses" className={GOLD}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
              <button type="button" onClick={() => setLoginOpen(true)} className="min-h-11 text-lg font-medium text-white underline decoration-white/40 decoration-2 underline-offset-8 transition-colors hover:decoration-[#ffc53d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{t("home.hero.start")}</button>
            </div>
          </div>
          <div className="min-w-0"><HomeBanners /></div>
        </div>
      </section>

      <HomeCourses headingClass={H2} />

      <section id="inside" className="scroll-mt-16 bg-[#fff3cf] sm:scroll-mt-20">
        <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-24">
          <h2 className={`${H2} max-w-[16ch]`}>{t("home.inside.title")}</h2>
          <div className="mt-10 grid gap-14 md:grid-cols-2 md:gap-10 lg:gap-20">
            {SCREENS.map(([screen, image]) => (
              <figure key={screen} className="flex flex-col">
                <figcaption className="mb-8">
                  <h3 className="font-display text-3xl font-bold leading-tight">{t(`home.inside.${screen}.title`)}</h3>
                  <p className="mt-2 max-w-[46ch] text-lg leading-8 text-[#4a4326]">{t(`home.inside.${screen}.body`)}</p>
                </figcaption>
                {/* Runs into the bottom edge of the section, like a phone held up from below. */}
                <div className="mx-auto w-full max-w-[26rem] overflow-hidden rounded-t-[2.25rem] border-x-[10px] border-t-[10px] border-[#14201b] bg-[#f8fafc] pt-5 md:mt-auto">
                  <Image src={image} alt={t(`home.inside.${screen}.alt`)} width={720} height={880} className="aspect-[4/5] w-full object-cover object-top" />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="for-everyone" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-16 sm:scroll-mt-20 sm:px-8 sm:py-24">
        <h2 className={`${H2} max-w-[18ch]`}>{t("home.everyone.title")}</h2>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
          <article>
            <Image src="/prepzo-learning-mentor.webp" alt={t("home.everyone.students.photoAlt")} width={1100} height={733} className="aspect-[4/3] w-full rounded-2xl object-cover" />
            <h3 className="mt-5 font-display text-3xl font-bold leading-tight">{t("home.everyone.students.title")}</h3>
            <p className="mt-2 max-w-[60ch] text-lg leading-8 text-[#365a4c]">{t("home.everyone.students.body")}</p>
          </article>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
            {AUDIENCE.map(([who, photo]) => (
              <article key={who} className="lg:grid lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-6">
                <Image src={photo} alt={t(`home.everyone.${who}.photoAlt`)} width={1100} height={733} className="aspect-[4/3] w-full rounded-2xl object-cover lg:aspect-square" />
                <div>
                  <h3 className="mt-5 font-display text-2xl font-bold leading-tight lg:mt-0">{t(`home.everyone.${who}.title`)}</h3>
                  <p className="mt-2 leading-7 text-[#365a4c]">{t(`home.everyone.${who}.body`)}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="start" className="scroll-mt-20 bg-[#00382a] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-16 sm:px-8 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="max-w-[14ch] text-balance font-display text-5xl font-bold leading-[.95] tracking-[-.02em] sm:text-7xl">{t("home.start.title")}</h2>
            <p className="mt-5 max-w-[50ch] text-lg leading-8 text-[#cfe6da]">{t("home.start.body")}</p>
          </div>
          <a href="#courses" className={`${GOLD} shrink-0 self-start lg:self-auto`}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
        </div>
      </section>

      <footer className="bg-white">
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
      <LoginModal isOpen={loginOpen} onClose={closeLogin} />
    </main>
  );
}
