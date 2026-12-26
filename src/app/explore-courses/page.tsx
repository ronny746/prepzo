"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { CourseCard, examsOf, type Course, type Exam } from "@/components/course/CourseCard";
import { SiteFooter } from "@/components/home/SiteFooter";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

const EXAMS: Exam[] = ["jee", "neet", "nursing"];

/** Public catalogue: every course on sale, with search and an exam filter. */
export default function ExploreCoursesPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [exam, setExam] = useState<Exam | null>(null);

  useEffect(() => {
    fetch("/api/v1/public/courses")
      .then((response) => response.json())
      .then((payload) => {
        if (!Array.isArray(payload?.data)) throw new Error("no course list");
        setCourses(payload.data);
      })
      .catch(() => {
        setFailed(true);
        setCourses([]);
      });
  }, []);

  // Only exams that have a course get a button.
  const exams = EXAMS.filter((value) => courses?.some((course) => examsOf(course).includes(value)));
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (courses || []).filter((course) => {
      // A course for every exam belongs under each of them.
      const matchesExam = !exam || examsOf(course).includes(exam) || course.targetExam === "ALL";
      const haystack = [course.name, course.tag, course.subtitle, course.description, course.targetExam, course.targetClass].filter(Boolean).join(" ").toLowerCase();
      return matchesExam && haystack.includes(needle);
    });
  }, [courses, exam, query]);

  const clear = () => {
    setQuery("");
    setExam(null);
  };
  const message = failed ? "failed" : courses?.length ? "noMatch" : "none";

  return (
    <main className="flex min-h-screen flex-col overflow-x-clip bg-white text-[#0c3a2b] selection:bg-[#ffc53d] selection:text-[#2b1d00]">
      <header className="sticky top-0 z-50 bg-[#00382a] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:h-20 sm:px-8">
          <Link href="/" className="inline-flex items-center py-1" aria-label={t("home.nav.home")}>
            <span className="sm:hidden"><PrepzoLogo variant="light" size="md" /></span>
            <span className="hidden sm:block"><PrepzoLogo variant="light" size="lg" /></span>
          </Link>
          <div className="flex items-center gap-8">
            <Link href="/" className="hidden py-2 font-medium text-[#d9ebe2] decoration-[#ffc53d] decoration-2 underline-offset-8 hover:text-white hover:underline sm:inline">{t("catalog.backHome")}</Link>
            <Link href="/login" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-xl bg-white px-4 font-semibold text-[#00382a] transition-colors hover:bg-[#ffe7a8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffc53d] sm:px-5">{t("home.nav.signIn")}</Link>
          </div>
        </div>
      </header>

      <section className="bg-[#00382a] text-white">
        <div className="mx-auto max-w-7xl px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-12">
          <h1 className="max-w-[16ch] text-balance font-display text-[3.25rem] font-bold leading-[.95] tracking-[-.02em] sm:text-7xl">{t("catalog.title")}</h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-8 text-[#cfe6da]">{t("catalog.body")}</p>
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex min-h-[3.25rem] items-center gap-3 rounded-xl bg-white px-4 text-[#0c3a2b] focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-[#ffc53d] lg:w-[26rem]">
              <Search aria-hidden="true" size={20} className="shrink-0 text-[#365a4c]" />
              <label htmlFor="course-search" className="sr-only">{t("catalog.searchLabel")}</label>
              <input id="course-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("catalog.searchHint")} className="w-full min-w-0 bg-transparent text-lg caret-[#005c42] outline-none placeholder:text-[#5b7d6f]" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label={t("catalog.clearSearch")} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-[#eaf5ee]"><X size={18} /></button>}
            </div>
            {exams.length > 1 && (
              <div role="group" aria-label={t("catalog.examLabel")} className="flex flex-wrap gap-2">
                {[null, ...exams].map((value) => (
                  <button key={value ?? "all"} type="button" aria-pressed={exam === value} onClick={() => setExam(value)} className={`min-h-11 rounded-xl px-4 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${exam === value ? "bg-[#ffc53d] text-[#2b1d00]" : "bg-white/10 text-white hover:bg-white/20"}`}>
                    {t(`catalog.exams.${value ?? "all"}`)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="catalog-count" className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <h2 id="catalog-count" aria-live="polite" className="font-display text-3xl font-bold leading-tight">
          {failed ? t("catalog.failedTitle") : courses === null ? t("catalog.loading") : t(shown.length === 1 ? "catalog.countOne" : "catalog.count", { count: shown.length })}
        </h2>
        <div className="mt-6 grid gap-6">
          {courses === null && [0, 1, 2].map((slot) => <div key={slot} aria-hidden="true" className="h-72 rounded-2xl bg-[#eaf5ee] motion-safe:animate-pulse" />)}
          {shown.map((course) => <CourseCard key={course._id} course={course} wide />)}
        </div>
        {courses !== null && shown.length === 0 && (
          <div className="rounded-2xl bg-[#fff3cf] p-8 sm:p-10">
            <p className="max-w-[52ch] text-lg leading-8">{t(`catalog.${message}`)}</p>
            {message !== "none" && (
              <button type="button" onClick={failed ? () => window.location.reload() : clear} className="mt-5 min-h-11 rounded-xl bg-[#005c42] px-5 font-semibold text-white transition-colors hover:bg-[#004933] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005c42]">{t(failed ? "catalog.retry" : "catalog.showAll")}</button>
            )}
          </div>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
