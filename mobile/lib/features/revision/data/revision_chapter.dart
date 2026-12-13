import 'package:lms/core/utils/split_title.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/resources/data/models/resource.dart';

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

/// Groups tests and materials whose titles name the same chapter, lowest
/// chapter number first. An item without a match gets a card of its own.
List<RevisionChapter> groupByChapter(
  List<ExamModel> tests,
  List<Resource> materials,
) {
  final chapters = <String, RevisionChapter>{};
  RevisionChapter chapterOf(String title) {
    final parts = splitTitle(title);
    final stripped = parts.name.replaceFirst(_notesSuffix, '').trim();
    final name = stripped.isEmpty ? parts.name : stripped;
    final match = _chapterNumber.firstMatch(parts.series ?? '');
    final chapter = chapters.putIfAbsent(
      name.toLowerCase(),
      () => RevisionChapter(name: name),
    );
    chapter.number ??= match == null ? null : int.parse(match.group(1)!);
    return chapter;
  }

  for (final t in tests) {
    chapterOf(t.title).tests.add(t);
  }
  for (final m in materials) {
    chapterOf(m.title).materials.add(m);
  }
  // Unnumbered ones keep the server's order, after the numbered chapters.
  final all = chapters.values.toList();
  return [
    ...all.where((c) => c.number != null).toList()
      ..sort((a, b) => a.number!.compareTo(b.number!)),
    ...all.where((c) => c.number == null),
  ];
}
