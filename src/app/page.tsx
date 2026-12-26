"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { LOOKS } from "@/components/course/CourseCard";
import { useEffect, useState } from "react";
import { HomeBanners } from "@/components/home/HomeBanners";
import { HomeCourses } from "@/components/home/HomeCourses";
import { LoginModal } from "@/components/LoginModal";
import { SiteFooter } from "@/components/home/SiteFooter";
import { SiteHeader } from "@/components/home/SiteHeader";
import { t } from "@/lib/i18n";

const EXAMS = ["jee", "neet", "nursing"] as const;
/** Real screens of the app, with what a student does on each. */
const SCREENS = [
  ["notes", "/prepzo-app-study-notes.webp"],
  ["tests", "/prepzo-app-practice-tests.webp"],
] as const;
const AUDIENCE = [
  ["students", "/prepzo-learning-mentor.webp"],
  ["parents", "/prepzo-parent-progress.webp"],
  ["educators", "/prepzo-live-class.webp"],
] as const;

const H2 = "text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-[2.5rem]";
const BUTTON = "inline-flex min-h-[3.25rem] items-center gap-2 rounded-lg px-7 text-lg font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/** Public home page: what is on sale first, then what is inside. */
export default function LandingPage() {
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
    <main className="min-h-screen overflow-x-clip bg-white text-ink selection:bg-primary-200">
      <SiteHeader onSignIn={() => setLoginOpen(true)} />

      <section className="bg-primary-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-8 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:pb-14 lg:pt-14">
          <div>
            <h1 className="text-balance text-[2.5rem] font-semibold leading-[1.12] tracking-tight sm:text-5xl xl:text-[3.625rem]">{t("home.hero.title")}</h1>
            <p className="mt-4 max-w-[46ch] text-lg leading-8 text-gray-700">{t("home.hero.body")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#courses" className={`${BUTTON} bg-primary text-white hover:bg-primary-700 focus-visible:outline-primary`}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
              <button type="button" onClick={() => setLoginOpen(true)} className={`${BUTTON} bg-white text-primary-700 hover:bg-primary-50 focus-visible:outline-primary`}>{t("home.hero.start")}</button>
            </div>
          </div>
          {/* Edge to edge on phones, so the offer text stays readable. */}
          <div className="-mx-5 min-w-0 sm:mx-0"><HomeBanners /></div>
        </div>
      </section>

      <nav aria-label={t("home.hero.exams")} className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 lg:pt-8">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[...EXAMS, null].map((exam) => {
            const { Icon, color } = exam ? LOOKS[exam] : { Icon: LayoutGrid, color: "#8A5A00" };
            return (
              <li key={exam ?? "all"}>
                <Link href={exam ? `/explore-courses?exam=${exam}` : "/explore-courses"} className="group flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 font-semibold transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:gap-4 sm:p-4 sm:text-lg">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ color, background: `color-mix(in srgb, ${color}, white 88%)` }}><Icon aria-hidden="true" size={22} /></span>
                  {t(exam ? `catalog.exams.${exam}` : "home.hero.all")}
                  <ArrowRight aria-hidden="true" size={18} className="ml-auto hidden text-gray-400 transition-transform motion-safe:group-hover:translate-x-1 sm:block" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <HomeCourses headingClass={H2} />

      <section id="inside" className="scroll-mt-16 bg-gray-50 sm:scroll-mt-[4.75rem]">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <h2 className={H2}>{t("home.inside.title")}</h2>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {SCREENS.map(([screen, image], index) => (
              <figure key={screen} className={`grid overflow-hidden rounded-3xl sm:grid-cols-[1fr_1.05fr] ${index ? "bg-secondary-100" : "bg-accent-100"}`}>
                <figcaption className="p-7 sm:self-center sm:pr-0">
                  <h3 className="text-2xl font-semibold leading-snug tracking-tight">{t(`home.inside.${screen}.title`)}</h3>
                  <p className="mt-3 leading-7 text-gray-700">{t(`home.inside.${screen}.body`)}</p>
                </figcaption>
                {/* Runs into the bottom edge of the panel, like a phone held up from below. */}
                <div className="mx-auto w-[82%] self-end overflow-hidden rounded-t-[1.75rem] border-x-8 border-t-8 border-ink bg-white pt-3 sm:mt-10">
                  <Image src={image} alt={t(`home.inside.${screen}.alt`)} width={720} height={880} className="aspect-[4/5] w-full object-cover object-top" />
                </div>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="for-everyone" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-14 sm:scroll-mt-[4.75rem] sm:px-8 sm:py-20">
        <h2 className={H2}>{t("home.everyone.title")}</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
          {AUDIENCE.map(([who, photo]) => (
            <article key={who}>
              <Image src={photo} alt={t(`home.everyone.${who}.photoAlt`)} width={1100} height={733} className="aspect-[4/3] w-full rounded-2xl object-cover" />
              <h3 className="mt-5 text-xl font-semibold leading-snug">{t(`home.everyone.${who}.title`)}</h3>
              <p className="mt-2 leading-7 text-gray-600">{t(`home.everyone.${who}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="start" className="mx-auto max-w-7xl px-5 pb-14 sm:px-8 sm:pb-20">
        <div className="flex flex-col gap-7 rounded-3xl bg-primary p-7 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className={H2}>{t("home.start.title")}</h2>
            <p className="mt-3 text-lg leading-8 text-primary-100">{t("home.start.body")}</p>
          </div>
          <a href="#courses" className={`${BUTTON} shrink-0 self-start bg-white text-primary-700 hover:bg-primary-50 focus-visible:outline-white lg:self-auto`}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
        </div>
      </section>

      <SiteFooter />
      <LoginModal isOpen={loginOpen} onClose={closeLogin} />
    </main>
  );
}
