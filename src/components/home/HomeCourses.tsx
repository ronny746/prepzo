import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CourseCard, type Course } from "@/components/course/CourseCard";
import { t } from "@/lib/i18n";

/**
 * Courses on sale, straight from the catalogue.
 * @param courses Null while they load.
 * @param headingClass Text style shared by the headings of the home page.
 */
export function HomeCourses({ courses, headingClass }: { courses: Course[] | null; headingClass: string }) {
  return (
    <section id="courses" aria-labelledby="courses-title" className="scroll-mt-16 pb-10 pt-7 sm:scroll-mt-[4.75rem] sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-7xl sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-5 sm:px-0">
          <div>
            <h2 id="courses-title" className={headingClass}>{t("home.courses.title")}</h2>
            <p className="mt-1 max-w-xl leading-7 text-gray-600">{t(courses?.length === 0 ? "home.courses.empty" : "home.courses.body")}</p>
          </div>
          <Link href="/explore-courses" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">{t("home.courses.all")} <ArrowRight aria-hidden="true" size={17} /></Link>
        </div>
        {/* Swiped sideways on phones and tablets, a plain grid on computers. */}
        <div className="mt-5 flex empty:hidden snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0">
          {courses
            ? courses.map((course) => <CourseCard key={course._id} course={course} />)
            : [0, 1, 2].map((slot) => <div key={slot} aria-hidden="true" className="h-[26rem] w-[86%] shrink-0 rounded-2xl bg-primary-50 motion-safe:animate-pulse sm:w-[calc(50%-.625rem)] lg:w-auto" />)}
        </div>
      </div>
    </section>
  );
}
