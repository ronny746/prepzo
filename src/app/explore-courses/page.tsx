"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { CourseCard, examsOf, type Course, type Exam } from "@/components/course/CourseCard";
import { SiteFooter } from "@/components/home/SiteFooter";
import { SiteHeader } from "@/components/home/SiteHeader";
import { t } from "@/lib/i18n";

const EXAMS: Exam[] = ["jee", "neet", "nursing"];

/** Public catalogue: every course on sale, with search and an exam filter. */
export default function ExploreCoursesPage() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [exam, setExam] = useState<Exam | null>(null);

  // The home page links here with an exam already chosen.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("exam") as Exam;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (EXAMS.includes(asked)) setExam(asked);
  }, []);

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
    <main className="flex min-h-screen flex-col overflow-x-clip bg-white text-ink selection:bg-primary-200">
      <SiteHeader />

      <section className="bg-primary-100">
        <div className="mx-auto max-w-7xl px-5 pb-9 pt-9 sm:px-8 sm:pb-12 sm:pt-12">
          <h1 className="text-balance text-[2.25rem] font-semibold leading-[1.15] tracking-tight sm:text-5xl">{t("catalog.title")}</h1>
          <p className="mt-3 max-w-[56ch] text-lg leading-8 text-gray-700">{t("catalog.body")}</p>
          <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="flex min-h-[3.25rem] items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 lg:w-[26rem]">
              <Search aria-hidden="true" size={20} className="shrink-0 text-gray-500" />
              <label htmlFor="course-search" className="sr-only">{t("catalog.searchLabel")}</label>
              <input id="course-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("catalog.searchHint")} className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-gray-500 sm:text-lg" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label={t("catalog.clearSearch")} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-gray-100"><X size={18} /></button>}
            </div>
            {exams.length > 1 && (
              <div role="group" aria-label={t("catalog.examLabel")} className="flex flex-wrap gap-2">
                {[null, ...exams].map((value) => (
                  <button key={value ?? "all"} type="button" aria-pressed={exam === value} onClick={() => setExam(value)} className={`min-h-11 rounded-lg border px-4 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${exam === value ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary"}`}>
                    {t(`catalog.exams.${value ?? "all"}`)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="catalog-count" className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <h2 id="catalog-count" aria-live="polite" className="text-2xl font-semibold leading-tight">
          {failed ? t("catalog.failedTitle") : courses === null ? t("catalog.loading") : t(shown.length === 1 ? "catalog.countOne" : "catalog.count", { count: shown.length })}
        </h2>
        <div className="mt-6 grid gap-6">
          {courses === null && [0, 1, 2].map((slot) => <div key={slot} aria-hidden="true" className="h-72 rounded-2xl bg-primary-50 motion-safe:animate-pulse" />)}
          {shown.map((course) => <CourseCard key={course._id} course={course} wide />)}
        </div>
        {courses !== null && shown.length === 0 && (
          <div className="rounded-2xl bg-accent-100 p-8 sm:p-10">
            <p className="max-w-[52ch] text-lg leading-8">{t(`catalog.${message}`)}</p>
            {message !== "none" && (
              <button type="button" onClick={failed ? () => window.location.reload() : clear} className="mt-5 min-h-11 rounded-lg bg-primary px-5 font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{t(failed ? "catalog.retry" : "catalog.showAll")}</button>
            )}
          </div>
        )}
      </section>

      <SiteFooter />
    </main>
  );
}
