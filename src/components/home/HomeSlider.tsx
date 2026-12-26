"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { LOOKS, examsOf, lookOf, groundFor, priceOf, type Course, type Exam } from "@/components/course/CourseCard";
import { t } from "@/lib/i18n";

const AUTOPLAY_MS = 6000;
const EXAMS: Exam[] = ["jee", "neet", "nursing"];
const BUTTON = "inline-flex min-h-11 items-center gap-2 rounded-lg px-5 text-[0.9375rem] sm:min-h-12 sm:px-6 sm:text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/** Picture beside a course: a real app screen where it shows that exam, else a study photo. */
const PICTURES: Record<Exam | "other", { src: string; alt: string; phone?: boolean }> = {
  jee: { src: "/prepzo-app-practice-tests.webp", alt: "home.inside.tests.alt", phone: true },
  nursing: { src: "/prepzo-app-study-notes.webp", alt: "home.inside.notes.alt", phone: true },
  neet: { src: "/prepzo-student-success.webp", alt: "home.slider.studentAlt" },
  other: { src: "/prepzo-student-success.webp", alt: "home.slider.studentAlt" },
};

/** One full-width slide: words on the left, a picture that runs to the right edge of the screen. */
function Slide({ ground, light = false, words, picture }: { ground: string; light?: boolean; words: ReactNode; picture: ReactNode }) {
  return (
    <div className={`relative flex h-full flex-col lg:min-h-[27rem] lg:justify-center ${light ? "text-ink" : "text-white"}`} style={{ background: ground }}>
      <div className="mx-auto w-full max-w-7xl px-5 pb-5 pt-6 sm:px-8 sm:pt-8 lg:py-10">
        <div className="lg:w-[52%] lg:pr-12">{words}</div>
      </div>
      {/* Grows on phones, so a slide with fewer words has a bigger picture and no gap. */}
      <div className="relative min-h-52 flex-1 overflow-hidden sm:min-h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:w-[46%]">{picture}</div>
    </div>
  );
}

/** Slide of a course on sale. Name, lines and price come from the catalogue, so they are never out of date. */
function CourseSlide({ course }: { course: Course }) {
  const { color } = lookOf(course);
  const { was, now, off } = priceOf(course);
  const picture = PICTURES[examsOf(course)[0] ?? "other"];
  const name = course.name.trim();
  return (
    <Slide
      ground={groundFor(color)}
      words={
        <>
          <p className="text-[0.9375rem] font-medium sm:text-base">{name}</p>
          <h2 className="mt-1 text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]">{course.tag || name}</h2>
          <ul className="mt-3 space-y-1.5 text-[0.9375rem] sm:mt-4 sm:text-base">
            {(course.features || []).slice(0, 3).map((feature) => (
              <li key={feature} className="flex gap-2.5 leading-6"><Check aria-hidden="true" size={18} className="mt-[3px] shrink-0 text-accent" />{feature}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-4 sm:mt-6">
            {now && (
              <p className="flex items-center gap-3 tabular-nums">
                <span className="text-[1.75rem] font-semibold leading-none sm:text-3xl tracking-tight">{now}</span>
                {was && <s className="text-white/80"><span className="sr-only">{t("home.courses.was")} </span>{was}</s>}
                {off > 0 && <span className="rounded-md bg-accent px-2 py-0.5 text-sm font-semibold text-ink">{t("home.courses.off", { percent: off })}</span>}
              </p>
            )}
            <Link href={`/explore-courses/${encodeURIComponent(course.slug || course._id)}`} aria-label={t("home.courses.viewNamed", { name })} className={`${BUTTON} bg-white text-ink hover:bg-primary-50 focus-visible:outline-white`}>
              {t("home.courses.view")} <ArrowRight aria-hidden="true" size={20} />
            </Link>
          </div>
        </>
      }
      picture={
        picture.phone ? (
          <div className="absolute inset-0 grid justify-center" style={{ background: `color-mix(in srgb, ${color}, white 82%)` }}>
            {/* Runs into the bottom edge, like a phone held up from below. */}
            <div className="mt-6 w-64 overflow-hidden rounded-t-[2rem] border-x-8 border-t-8 border-ink bg-white pt-3 sm:w-80 lg:mt-12 lg:w-[22rem]">
              <Image src={picture.src} alt={t(picture.alt)} width={720} height={880} className="w-full" />
            </div>
          </div>
        ) : (
          <Image src={picture.src} alt={t(picture.alt)} fill sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover object-[50%_20%]" />
        )
      }
    />
  );
}

/**
 * Slider across the whole width of the home page: Prepzo first, then every course on sale.
 * @param courses Null while they load; the first slide does not wait for them.
 * @param onStart Opens the login box.
 */
export function HomeSlider({ courses, onStart }: { courses: Course[] | null; onStart: () => void }) {
  const [current, setCurrent] = useState(0);
  // Once a visitor picks a slide, it stays until they press play.
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const touching = useRef(false);
  const count = 1 + (courses?.length ?? 0);

  const goTo = (index: number) => {
    const el = track.current;
    if (!el) return;
    const target = (index + count) % count;
    // From the last slide to the first it jumps, instead of running back through all of them.
    const smooth = target === index && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (count < 2 || held || hovered) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => goTo(current + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- goTo only reads refs and count
  }, [count, current, held, hovered]);

  const pick = (index: number) => {
    setHeld(true);
    goTo(index);
  };

  const slides = [
    <Slide
      key="prepzo"
      light
      ground="#E2F4EA"
      words={
        <>
          <h1 className="text-balance text-[1.625rem] font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.625rem]">{t("home.hero.title")}</h1>
          <p className="mt-2.5 max-w-[48ch] text-[0.9375rem] leading-6 text-gray-700 sm:mt-3 sm:text-base sm:leading-7">{t("home.hero.body")}</p>
          <nav aria-label={t("home.hero.exams")} className="mt-4 sm:mt-5">
            <ul className="flex flex-wrap gap-2 sm:gap-2.5">
              {EXAMS.map((exam) => {
                const { Icon, color } = LOOKS[exam];
                return (
                  <li key={exam}>
                    <Link href={`/explore-courses?exam=${exam}`} className="flex min-h-11 items-center gap-2 rounded-lg bg-white px-3 text-[0.9375rem] font-semibold sm:px-4 sm:text-base transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                      <Icon aria-hidden="true" size={22} style={{ color }} />{t(`catalog.exams.${exam}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-3">
            <a href="#courses" className={`${BUTTON} bg-primary text-white hover:bg-primary-700 focus-visible:outline-primary`}>{t("home.hero.courses")} <ArrowRight aria-hidden="true" size={20} /></a>
            <button type="button" onClick={onStart} className={`${BUTTON} text-primary-700 hover:bg-white focus-visible:outline-primary`}>{t("home.hero.start")}</button>
          </div>
        </>
      }
      picture={<Image src="/prepzo-study-hero.webp" alt={t("home.hero.photoAlt")} fill priority sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover object-[80%_50%]" />}
    />,
    ...(courses || []).map((course) => <CourseSlide key={course._id} course={course} />),
  ];

  const arrow = "absolute top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-primary shadow-lg transition-colors hover:bg-primary-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary xl:grid";

  return (
    <section aria-roledescription="carousel" aria-label={t("home.slider.label")} className="relative" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div
        ref={track}
        onScroll={(event) => {
          setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth));
          // Only a sideways swipe scrolls this element, so moving down the page does not stop the slides.
          if (touching.current) setHeld(true);
        }}
        onTouchStart={() => { touching.current = true; }}
        onTouchEnd={() => { touching.current = false; }}
        onTouchCancel={() => { touching.current = false; }}
        // Not on the whole section: focusing the pause button would hold the slides, and its click let them go again.
        onFocus={() => setHeld(true)}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, index) => (
          // `inert` keeps the slides off screen out of the keyboard order and away from screen readers.
          <div key={slide.key} inert={index !== current} className="w-full shrink-0 snap-center">{slide}</div>
        ))}
      </div>
      {count > 1 && (
        <>
          <button type="button" onClick={() => pick(current - 1)} aria-label={t("home.slider.previous")} className={`${arrow} left-3`}><ChevronLeft size={24} /></button>
          <button type="button" onClick={() => pick(current + 1)} aria-label={t("home.slider.next")} className={`${arrow} right-3`}><ChevronRight size={24} /></button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full bg-white px-2 shadow-lg">
            <button type="button" onClick={() => setHeld(!held)} aria-label={t(held ? "home.slider.play" : "home.slider.pause")} className="grid h-9 w-9 place-items-center rounded-full text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary motion-reduce:hidden">
              {held ? <Play aria-hidden="true" size={14} fill="currentColor" /> : <Pause aria-hidden="true" size={14} fill="currentColor" />}
            </button>
            {slides.map((slide, index) => (
              <button key={slide.key} type="button" onClick={() => pick(index)} aria-label={t("home.slider.goTo", { number: index + 1 })} aria-current={index === current} className="grid h-9 min-w-8 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <span className={`h-2 rounded-full transition-[width,background-color] duration-300 ${index === current ? "w-6 bg-primary" : "w-2 bg-gray-400"}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
