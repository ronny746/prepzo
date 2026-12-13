/// Splits "Class 10 Maths Chapter 1: Real Numbers" into the chapter name and
/// the part before the colon, so screens can show the chapter name on its own
/// line. A title without a colon comes back whole, with no series.
({String name, String? series}) splitTitle(String title) {
  final i = title.indexOf(':');
  if (i <= 0 || i >= title.length - 1) return (name: title, series: null);
  return (
    name: title.substring(i + 1).trim(),
    series: title.substring(0, i).trim(),
  );
}
