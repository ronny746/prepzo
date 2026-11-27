/// One spelling per subject, so "PHYSICS", "physics " and "Physics" are
/// counted and shown as a single "Physics" (the question bank mixes cases).
String canonicalSubjectName(String raw) {
  final s = raw.trim().replaceAll(RegExp(r'\s+'), ' ');
  if (s.isEmpty) return s;
  const known = {
    'physics': 'Physics',
    'chemistry': 'Chemistry',
    'mathematics': 'Mathematics',
    'maths': 'Mathematics',
    'math': 'Mathematics',
    'biology': 'Biology',
    'botany': 'Botany',
    'zoology': 'Zoology',
  };
  final hit = known[s.toLowerCase()];
  if (hit != null) return hit;
  // Unknown names: keep words, but fix ALL-CAPS / all-lower to Title Case.
  if (s == s.toUpperCase() || s == s.toLowerCase()) {
    return s
        .split(' ')
        .map(
          (w) =>
              w.isEmpty ? w : w[0].toUpperCase() + w.substring(1).toLowerCase(),
        )
        .join(' ');
  }
  return s;
}
