/**
 * Course colour helper.
 *
 * Why: courses created from the shared ARKE defaults still store ARKE's navy
 * (#0B132B) or gold (#C99A2E). Prepzo shows those in its own emerald/amber;
 * any other colour an admin picked is kept as is.
 */
const LEGACY_BRAND: Record<string, string> = {
  '#0B132B': '#025036', // ARKE navy -> Prepzo emerald
  '#1C2541': '#025036', // ARKE navy (light) -> Prepzo emerald
  '#C99A2E': '#E5A00D', // ARKE gold -> Prepzo amber
};

/**
 * Returns the colour to paint a course with.
 * @param color    Stored course colour, e.g. `#0B132B`.
 * @param fallback Used when no colour is stored.
 */
export function courseColor(color: string | null | undefined, fallback = '#025036'): string {
  const value = (color || '').trim();
  if (!value) return fallback;
  return LEGACY_BRAND[value.toUpperCase()] || value;
}
