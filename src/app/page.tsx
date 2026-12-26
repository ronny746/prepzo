"use client";

import Image from "next/image";
import { ArrowRight, ChartNoAxesColumn, ClipboardList, MessageCircleQuestion, NotebookText, Target, Timer, Video } from "lucide-react";
import type { Course } from "@/components/course/CourseCard";
import { useEffect, useState } from "react";
import { HomeCourses } from "@/components/home/HomeCourses";
import { HomeSlider } from "@/components/home/HomeSlider";
import { LoginModal } from "@/components/LoginModal";
import { SiteFooter } from "@/components/home/SiteFooter";
import { SiteHeader } from "@/components/home/SiteHeader";
import { t } from "@/lib/i18n";

/** What the courses offer between them, in a few words under the first screen. */
const GETS = [["notes", NotebookText], ["tests", Timer], ["live", Video], ["report", ChartNoAxesColumn]] as const;
/** The rest of the student portal; notes and tests have their own pictures. */
const MORE = [
  ["report", Target, "#0A7A55"],
  ["live", Video, "#12407A"],
  ["practice", ClipboardList, "#8A5A00"],
  ["doubts", MessageCircleQuestion, "#7A2E4D"],
] as const;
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

const H2 = "text-balance text-[1.375rem] font-semibold leading-tight tracking-tight sm:text-[1.875rem]";
const BUTTON = "inline-flex min-h-12 items-center gap-2 rounded-lg px-6 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/** Public home page: what is on sale first, then what is inside. */
export default function LandingPage() {
  const [loginOpen, setLoginOpen] = useState(false);
  // Null while loading. The slider and the course cards share the list.
  const [courses, setCourses] = useState<Course[] | null>(null);

  useEffect(() => {
    fetch("/api/v1/public/courses")
      .then((response) => response.json())
      .then((payload) => setCourses(Array.isArray(payload?.data) ? payload.data : []))
      .catch(() => setCourses([]));
  }, []);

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

      <HomeSlider courses={courses} onStart={() => setLoginOpen(true)} />

      <div className="bg-primary text-white">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-3 px-5 py-3.5 text-sm font-medium sm:px-8 sm:text-base lg:grid-cols-4">
          {GETS.map(([item, Icon]) => (
            <li key={item} className="flex items-center gap-2.5 leading-snug"><Icon aria-hidden="true" size={20} className="shrink-0 text-accent" />{t(`home.gets.${item}`)}</li>
          ))}
        </ul>
      </div>

      <HomeCourses courses={courses} headingClass={H2} />

      <section id="inside" className="scroll-mt-16 bg-gray-50 sm:scroll-mt-[4.75rem]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
          <h2 className={H2}>{t("home.inside.title")}</h2>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {SCREENS.map(([screen, image], index) => (
              <figure key={screen} className={`grid overflow-hidden rounded-3xl sm:grid-cols-[1fr_1.05fr] ${index ? "bg-secondary-100" : "bg-accent-100"}`}>
                <figcaption className="p-7 sm:self-center sm:pr-0">
                  <h3 className="text-lg font-semibold leading-snug sm:text-xl">{t(`home.inside.${screen}.title`)}</h3>
                  <p className="mt-3 leading-7 text-gray-700">{t(`home.inside.${screen}.body`)}</p>
                </figcaption>
                {/* Runs into the bottom edge of the panel, like a phone held up from below. */}
                <div className="mx-auto w-[82%] self-end overflow-hidden rounded-t-[1.75rem] border-x-8 border-t-8 border-ink bg-white pt-3 sm:mt-10">
                  <Image src={image} alt={t(`home.inside.${screen}.alt`)} width={720} height={880} className="aspect-[4/5] w-full object-cover object-top" />
                </div>
              </figure>
            ))}
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MORE.map(([item, Icon, color]) => (
              <li key={item} className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-5 sm:block">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ color, background: `color-mix(in srgb, ${color}, white 88%)` }}><Icon aria-hidden="true" size={22} /></span>
                <div className="sm:mt-4">
                  <h3 className="font-semibold leading-snug">{t(`home.more.${item}.title`)}</h3>
                  <p className="mt-1 text-[0.9375rem] leading-6 text-gray-600">{t(`home.more.${item}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="for-everyone" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-10 sm:scroll-mt-[4.75rem] sm:px-8 sm:py-14">
        <h2 className={H2}>{t("home.everyone.title")}</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3 md:gap-6">
          {AUDIENCE.map(([who, photo]) => (
            <article key={who}>
              <Image src={photo} alt={t(`home.everyone.${who}.photoAlt`)} width={1100} height={733} className="aspect-[4/3] w-full rounded-2xl object-cover" />
              <h3 className="mt-4 text-lg font-semibold leading-snug">{t(`home.everyone.${who}.title`)}</h3>
              <p className="mt-2 leading-7 text-gray-600">{t(`home.everyone.${who}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="start" className="mx-auto max-w-7xl px-5 pb-10 sm:px-8 sm:pb-14">
        <div className="flex flex-col gap-7 rounded-3xl bg-primary p-7 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className={H2}>{t("home.start.title")}</h2>
            <p className="mt-2 leading-7 text-primary-100">{t("home.start.body")}</p>
          </div>
          <a href="#courses" className={`${BUTTON} shrink-0 self-start bg-white text-primary-700 hover:bg-primary-50 focus-visible:outline-white lg:self-auto`}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
        </div>
      </section>

      <SiteFooter />
      <LoginModal isOpen={loginOpen} onClose={closeLogin} />
    </main>
  );
}
