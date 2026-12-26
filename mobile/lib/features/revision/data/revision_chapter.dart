import 'package:lms/core/utils/split_title.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/features/revision/data/revision_models.dart';

/// One chapter of a revision subject: its notes and videos next to its tests.
class RevisionChapter {
  RevisionChapter({required this.name, this.number});

  final String name;

  /// From "... Chapter 3: Name"; null when the title has no chapter number.
  int? number;
  final List<ExamModel> tests = [];
  final List<Resource> materials = [];
}

final _chapterNumber = RegExp(
  r'\bch(?:apter)?\.?\s*(\d+)',
  caseSensitive: false,
);
// "(Notes)" or a last word "notes" only says what the file is.
final _notesSuffix = RegExp(
  r'\s*(\(notes\)|\bnotes)\s*$',
  caseSensitive: false,
);

/// A unit of a subject, such as "Cardiovascular System". [name] is empty for
/// chapters that are in no unit.
class RevisionSection {
  RevisionSection(this.name);

  final String name;
  final List<RevisionChapter> chapters = [];
}

/// Puts one subject into study order, the same way as the website
/// (groupByChapter in src/lib/revision.ts): units, and in them chapters by
/// number. Items with the same saved position in [places] are one chapter;
/// the others are matched by the chapter name in the title. Chapters without
/// a number stay last, in the server's order.
List<RevisionSection> groupByChapter(
  List<ExamModel> tests,
  List<Resource> materials, {
  Map<String, RevisionPlace> places = const {},
}) {
  const none = (section: '', chapter: '', order: null);
  final chapters = <String, RevisionChapter>{};
  final unitOf = <RevisionChapter, String>{};

  RevisionChapter chapterOf(String id, String title) {
    final place = places[id] ?? none;
    final parts = splitTitle(title);
    final stripped = parts.name.replaceFirst(_notesSuffix, '').trim();
    final name = place.chapter.isNotEmpty
        ? place.chapter
        : stripped.isEmpty
        ? parts.name
        : stripped;
    final lower = name.toLowerCase();
    final key =
        '${place.section}|${place.order == null ? lower : '#${place.order}'}';
    var chapter = chapters[key];
    if (chapter == null && place.order == null) {
      // An item added later without a position joins the chapter of its name.
      for (final c in chapters.values) {
        if (c.name.toLowerCase() == lower &&
            (place.section.isEmpty || unitOf[c] == place.section)) {
          chapter = c;
          break;
        }
      }
    }
    if (chapter == null) {
      chapter = chapters[key] = RevisionChapter(name: name);
      unitOf[chapter] = place.section;
    }
    final match = _chapterNumber.firstMatch(parts.series ?? '');
    chapter.number ??=
        place.order ?? (match == null ? null : int.parse(match.group(1)!));
    return chapter;
  }

  // Placed items first, so the others can join their chapters.
  for (final placed in [true, false]) {
    bool now(String id) => (places[id]?.order != null) == placed;
    for (final t in tests.where((t) => now(t.id))) {
      chapterOf(t.id, t.title).tests.add(t);
    }
    for (final m in materials.where((m) => now(m.id))) {
      chapterOf(m.id, m.title).materials.add(m);
    }
  }

  final all = chapters.values.toList();
  final ordered = [
    ...all.where((c) => c.number != null).toList()
      ..sort((a, b) => a.number!.compareTo(b.number!)),
    ...all.where((c) => c.number == null),
  ];
  final sections = <String, RevisionSection>{};
  for (final c in ordered) {
    final unit = unitOf[c]!;
    sections.putIfAbsent(unit, () => RevisionSection(unit)).chapters.add(c);
  }
  return sections.values.toList();
}
