"use client";

import Link from "next/link";
import { ArrowRight, Atom, BriefcaseMedical, Check, GraduationCap, Stethoscope, type LucideIcon } from "lucide-react";
import { courseClassLabel } from "@/lib/courseClass";
import { courseColor } from "@/lib/courseColor";
import { t } from "@/lib/i18n";

/** A course as the public catalogue sends it. */
export type Course = {
  _id: string;
  slug?: string;
  name: string;
  tag?: string;
  badge?: string;
  subtitle?: string;
  color?: string;
  targetExam?: string;
  features?: string[];
  fee?: number;
  actualFee?: number;
  description?: string;
  duration?: string;
  targetClass?: string;
  targetClasses?: string[];
  medium?: string;
};

const DEFAULT_COLOR = courseColor(null);

export type Exam = "nursing" | "neet" | "jee";

/**
 * Exams a course is for; empty when it is none of the known ones. The name and
 * tag count too, because the stored target exam can be a wider one (class 11-12).
 * The first one decides the look of the card.
 */
export function examsOf(course: Course): Exam[] {
  const text = [course.targetExam, course.tag, course.name].join(" ").toUpperCase();
  return (["nursing", "neet", "jee"] as const).filter((exam) => text.includes(exam.toUpperCase()));
}

/** Icon and colour of each exam, the same as on the app's Home. */
export const LOOKS: Record<Exam | "other", { Icon: LucideIcon; color: string }> = {
  nursing: { Icon: BriefcaseMedical, color: "#7A2E4D" },
  neet: { Icon: Stethoscope, color: "#12407A" },
  jee: { Icon: Atom, color: "#0A7A55" },
  other: { Icon: GraduationCap, color: "#0A7A55" },
};

/**
 * Icon and colour of a course by its exam, the same as on the app's Home. A
 * colour the admin picked is kept; only the default brand green changes.
 */
export function lookOf(course: Course): { Icon: LucideIcon; color: string } {
  const look = LOOKS[examsOf(course)[0] ?? "other"];
  const picked = courseColor(course.color);
  return picked.toUpperCase() === DEFAULT_COLOR.toUpperCase() ? look : { ...look, color: picked };
}

/** The course colour made dark enough to read, also when an admin picked a light one. */
export function groundFor(color: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  // Relative luminance as WCAG defines it; other colour formats count as light.
  const [r, g, b] = [0, 2, 4].map((at) => {
    const part = hex ? parseInt(hex.slice(at, at + 2), 16) / 255 : 1;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18;
  return `color-mix(in srgb, ${color}, black ${light ? 55 : 10}%)`;
}

const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** Price as shown to a visitor: what it costs now, the earlier price and the discount in percent. */
export function priceOf(course: Course): { now: string | null; was: string | null; off: number } {
  // A course saved without a fee must not look free.
  if (typeof course.fee !== "number") return { now: null, was: null, off: 0 };
  const was = course.actualFee || 0;
  const off = was > course.fee ? Math.round(((was - course.fee) / was) * 100) : 0;
  return { now: course.fee ? rupees(course.fee) : t("home.courses.free"), was: off > 0 ? rupees(was) : null, off };
}

/**
 * Card of a course on sale; the whole card opens the course page.
 * @param wide Full-width row with every feature, for the courses page.
 */
export function CourseCard({ course, wide = false }: { course: Course; wide?: boolean }) {
  const { Icon, color } = lookOf(course);
  const { now, was, off } = priceOf(course);
  // The course page also accepts an id, for a course saved without a slug.
  const href = `/explore-courses/${encodeURIComponent(course.slug || course._id)}`;

  // "ALL" is how the catalogue stores "no limit"; it says nothing to a student.
  const facts = [courseClassLabel(course), course.duration, course.medium].filter((fact) => fact && fact !== "ALL");
  const features = course.features || [];

  // The course's own colour, dark enough to read, on a light tint of itself.
  const dark = groundFor(color);
  const tint = `color-mix(in srgb, ${color}, white 88%)`;

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow duration-200 hover:shadow-lg ${wide ? "lg:grid lg:grid-cols-[21rem_1fr]" : "w-[86%] shrink-0 snap-center sm:w-[calc(50%-.625rem)] lg:w-auto"}`}>
      <div className="relative flex min-h-36 flex-col justify-end overflow-hidden p-5" style={{ background: tint, color: dark }}>
        <Icon aria-hidden="true" className="absolute -right-4 -top-4 h-32 w-32 opacity-[.14]" strokeWidth={1.5} />
        {(off > 0 || (wide && course.badge)) && (
          <div className="relative mb-auto flex flex-wrap gap-2 pb-5 text-sm font-semibold">
            {off > 0 && <span className="rounded-md bg-accent px-2.5 py-1 text-ink">{t("home.courses.off", { percent: off })}</span>}
            {wide && course.badge && <span className="rounded-md bg-white px-2.5 py-1">{course.badge}</span>}
          </div>
        )}
        {/* The exam is what a student looks for, so it is the biggest word. */}
        {course.tag && <p className="relative text-2xl font-semibold leading-tight tracking-tight sm:text-[1.625rem]">{course.tag}</p>}
        <h3 className="relative mt-0.5 font-medium leading-snug">{course.name.trim()}</h3>
      </div>
      <div className={`flex flex-1 flex-col p-5 text-[0.9375rem] ${wide ? "lg:p-7" : ""}`}>
        {course.subtitle && <p className="mb-3 leading-6 text-gray-600">{course.subtitle}</p>}
        <ul className={`text-gray-700 ${wide ? "grid gap-x-8 gap-y-2.5 sm:grid-cols-2" : "space-y-2.5"}`}>
          {(wide ? features : features.slice(0, 4)).map((feature) => (
            <li key={feature} className="flex gap-2.5"><Check aria-hidden="true" size={18} className="mt-1 shrink-0 text-primary" />{feature}</li>
          ))}
        </ul>
        {/* On the small card one lone word, such as the language, says too little. */}
        {facts.length > (wide ? 0 : 1) && <p className="mt-5 text-gray-600">{facts.join(" · ")}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <p className="tabular-nums">
            {was && <s className="block text-sm text-gray-500"><span className="sr-only">{t("home.courses.was")} </span>{was}</s>}
            {now && <span className="text-2xl font-semibold leading-none tracking-tight text-ink">{now}</span>}
          </p>
          {/* The link covers the card, so the whole card can be tapped. */}
          <Link href={href} aria-label={t("home.courses.viewNamed", { name: course.name.trim() })} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-white transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:bg-primary-700 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-primary">
            {t("home.courses.view")} <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}
