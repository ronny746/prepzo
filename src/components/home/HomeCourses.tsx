"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { CourseCard, type Course } from "@/components/course/CourseCard";
import { t } from "@/lib/i18n";

/**
 * Courses on sale, straight from the catalogue.
 * @param headingClass Text style shared by the headings of the home page.
 */
export function HomeCourses({ headingClass }: { headingClass: string }) {
  const [courses, setCourses] = useState<Course[] | null>(null);

  useEffect(() => {
    fetch("/api/v1/public/courses")
      .then((response) => response.json())
      .then((payload) => setCourses(Array.isArray(payload?.data) ? payload.data : []))
      .catch(() => setCourses([]));
  }, []);

  return (
    <section id="courses" aria-labelledby="courses-title" className="scroll-mt-16 py-16 sm:scroll-mt-20 sm:py-24">
      <div className="mx-auto max-w-7xl sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 sm:px-0">
          <div>
            <h2 id="courses-title" className={headingClass}>{t("home.courses.title")}</h2>
            <p className="mt-3 max-w-xl text-lg leading-8 text-[#365a4c]">{t(courses?.length === 0 ? "home.courses.empty" : "home.courses.body")}</p>
          </div>
          <Link href="/explore-courses" className="inline-flex min-h-11 items-center gap-1.5 text-lg font-semibold text-[#005c42] underline-offset-4 hover:underline">{t("home.courses.all")} <ArrowRight aria-hidden="true" size={17} /></Link>
        </div>
        {/* Swiped sideways on phones and tablets, a plain grid on computers. */}
        <div className="mt-7 flex empty:hidden snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
          {courses
            ? courses.map((course) => <CourseCard key={course._id} course={course} />)
            : [0, 1, 2].map((slot) => <div key={slot} aria-hidden="true" className="h-[26rem] w-[85%] shrink-0 rounded-2xl bg-[#e7f3ec] motion-safe:animate-pulse sm:w-[calc(50%-.625rem)] lg:w-auto" />)}
        </div>
      </div>
    </section>
  );
}
