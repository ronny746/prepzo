/**
 * Who a course is for, in words.
 *
 * Why: `targetClass` also decides which students see a course, by exact match,
 * so a course for two classes keeps "ALL" there and lists them in `targetClasses`.
 */
import { t } from "@/lib/i18n";

/** Returns e.g. "Class 12 and droppers", or null when the course has no limit. */
export function courseClassLabel(course: { targetClass?: string; targetClasses?: string[] }): string | null {
  const classes = (course.targetClasses || []).filter((name) => name && name !== "ALL");
  if (classes.length) {
    const names = classes.map((name) => (name === "Dropper" ? t("catalog.droppers") : name));
    return new Intl.ListFormat("en-IN", { type: "conjunction" }).format(names);
  }
  return course.targetClass && course.targetClass !== "ALL" ? course.targetClass : null;
}
