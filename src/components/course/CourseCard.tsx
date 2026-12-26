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

const LOOKS: Record<Exam | "other", { Icon: LucideIcon; color: string }> = {
  nursing: { Icon: BriefcaseMedical, color: "#7A2E4D" },
  neet: { Icon: Stethoscope, color: "#12407A" },
  jee: { Icon: Atom, color: "#005C42" },
  other: { Icon: GraduationCap, color: "#005C42" },
};

/**
 * Icon and colour of a course by its exam, the same as on the app's Home. A
 * colour the admin picked is kept; only the default brand green changes.
 */
function lookOf(course: Course): { Icon: LucideIcon; color: string } {
  const look = LOOKS[examsOf(course)[0] ?? "other"];
  const picked = courseColor(course.color);
  return picked.toUpperCase() === DEFAULT_COLOR.toUpperCase() ? look : { ...look, color: picked };
}

/** White text needs a dark ground, also when an admin picked a light colour. */
function groundFor(color: string): string {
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

/**
 * Card of a course on sale; the whole card opens the course page.
 * @param wide Full-width row with every feature, for the courses page.
 */
export function CourseCard({ course, wide = false }: { course: Course; wide?: boolean }) {
  const { Icon, color } = lookOf(course);
  // A course saved without a fee must not look free.
  const priced = typeof course.fee === "number";
  const fee = course.fee ?? 0;
  const was = course.actualFee || 0;
  const off = priced && was > fee ? Math.round(((was - fee) / was) * 100) : 0;
  // The course page also accepts an id, for a course saved without a slug.
  const href = `/explore-courses/${encodeURIComponent(course.slug || course._id)}`;

  // "ALL" is how the catalogue stores "no limit"; it says nothing to a student.
  const facts = [courseClassLabel(course), course.duration, course.medium].filter((fact) => fact && fact !== "ALL");
  const features = course.features || [];

  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#005c42]/15 bg-white transition-shadow duration-300 hover:shadow-[0_18px_40px_rgba(0,73,51,.14)] ${wide ? "lg:grid lg:grid-cols-[22rem_1fr]" : "w-[85%] shrink-0 snap-center sm:w-[calc(50%-.625rem)] lg:w-auto"}`}>
      <div className="relative flex min-h-52 flex-col justify-end overflow-hidden p-6 pt-20 text-white" style={{ background: groundFor(color) }}>
        <Icon aria-hidden="true" className="absolute -right-6 -top-6 h-40 w-40 text-white/[.14] transition-transform duration-500 ease-out motion-safe:group-hover:-translate-y-1.5" strokeWidth={1.25} />
        <div className="absolute left-6 top-6 flex flex-wrap gap-2 font-semibold">
          {off > 0 && <span className="rounded-lg bg-[#ffc53d] px-3 py-1 text-[#2b1d00]">{t("home.courses.off", { percent: off })}</span>}
          {wide && course.badge && <span className="rounded-lg bg-white px-3 py-1 text-[#0c3a2b]">{course.badge}</span>}
        </div>
        {/* The exam is what a student looks for, so it is the biggest word. */}
        {course.tag && <p className="relative font-display text-[2.75rem] font-bold leading-none tracking-[-.015em]">{course.tag}</p>}
        <h3 className="relative mt-1.5 text-lg font-medium leading-snug">{course.name.trim()}</h3>
      </div>
      <div className={`flex flex-1 flex-col p-6 ${wide ? "lg:p-8" : ""}`}>
        {course.subtitle && <p className="mb-4 leading-7 text-[#365a4c]">{course.subtitle}</p>}
        <ul className={`text-[#1d4a3a] ${wide ? "grid gap-x-8 gap-y-2.5 sm:grid-cols-2" : "space-y-2.5"}`}>
          {(wide ? features : features.slice(0, 3)).map((feature) => (
            <li key={feature} className="flex gap-2.5"><Check aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-[#005c42]" />{feature}</li>
          ))}
        </ul>
        {wide && facts.length > 0 && <p className="mt-5 text-[#365a4c]">{facts.join(" · ")}</p>}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-7">
          <p className="tabular-nums">
            {off > 0 && <s className="block text-sm text-[#5b7d6f]"><span className="sr-only">{t("home.courses.was")} </span>{rupees(was)}</s>}
            {priced && <span className="font-display text-4xl font-bold leading-none text-[#0c3a2b]">{fee ? rupees(fee) : t("home.courses.free")}</span>}
          </p>
          {/* The link covers the card, so the whole card can be tapped. */}
          <Link href={href} aria-label={t("home.courses.viewNamed", { name: course.name.trim() })} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#005c42] px-5 font-semibold text-white transition-colors after:absolute after:inset-0 after:rounded-2xl hover:bg-[#004933] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-[#e8a400]">
            {t("home.courses.view")} <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}
