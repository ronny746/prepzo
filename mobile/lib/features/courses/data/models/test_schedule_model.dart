/// Course test-series planner set by the admin (same data the website shows).
class TestScheduleRow {
  const TestScheduleRow({
    required this.date,
    required this.testType,
    this.kind = 'MINOR',
    this.syllabus = const [],
  });

  /// Test day as an IST calendar date (time part is midnight).
  final DateTime date;
  final String testType;

  /// MINOR, MAJOR, FULL (full syllabus) or SUBJECT (one full subject).
  final String kind;

  /// One entry per subject column, or a single entry meant for every subject.
  final List<String> syllabus;

  /// True when one syllabus line covers all subjects (e.g. "Full NEET syllabus").
  bool get isMerged => syllabus.length <= 1;

  static TestScheduleRow? fromJson(Map<String, dynamic> json) {
    final raw = DateTime.tryParse(json['date']?.toString() ?? '');
    final testType = json['testType']?.toString().trim() ?? '';
    if (raw == null || testType.isEmpty) return null;
    return TestScheduleRow(
      date: istDate(raw),
      testType: testType,
      kind: (json['kind']?.toString() ?? 'MINOR').toUpperCase(),
      syllabus:
          (json['syllabus'] as List<dynamic>?)
              ?.map((e) => e?.toString() ?? '')
              .toList() ??
          const [],
    );
  }

  Map<String, dynamic> toJson() => {
    'date': date.toIso8601String(),
    'testType': testType,
    'kind': kind,
    'syllabus': syllabus,
  };
}

/// Calendar day in India for a server timestamp, so the planner shows the
/// same date as the website whatever the phone's time zone is.
DateTime istDate(DateTime value) {
  final ist = value.toUtc().add(const Duration(hours: 5, minutes: 30));
  return DateTime(ist.year, ist.month, ist.day);
}

class TestScheduleModel {
  const TestScheduleModel({
    this.title = '',
    this.subtitle = '',
    this.subjects = const [],
    this.rows = const [],
  });

  final String title;
  final String subtitle;
  final List<String> subjects;
  final List<TestScheduleRow> rows;

  /// Null when the course has no planner (or no usable rows).
  static TestScheduleModel? fromJson(dynamic json) {
    if (json is! Map) return null;
    final map = Map<String, dynamic>.from(json);
    final rows =
        (map['rows'] as List<dynamic>? ?? [])
            .whereType<Map>()
            .map((r) => TestScheduleRow.fromJson(Map<String, dynamic>.from(r)))
            .whereType<TestScheduleRow>()
            .toList()
          ..sort((a, b) => a.date.compareTo(b.date));
    if (rows.isEmpty) return null;
    return TestScheduleModel(
      title: map['title']?.toString() ?? '',
      subtitle: map['subtitle']?.toString() ?? '',
      subjects:
          (map['subjects'] as List<dynamic>?)
              ?.map((e) => e.toString())
              .where((e) => e.trim().isNotEmpty)
              .toList() ??
          const [],
      rows: rows,
    );
  }

  /// Index of the first test on or after [today] (IST day), or -1 when all are done.
  int nextIndex(DateTime today) {
    final day = DateTime(today.year, today.month, today.day);
    return rows.indexWhere((r) => !r.date.isBefore(day));
  }

  int countOf(String kind) => rows.where((r) => r.kind == kind).length;

  /// The series as students experience it: blocks of chapter-wise minors
  /// closed by a cumulative major, then a final sprint of full-syllabus and
  /// full-subject tests. A schedule without majors is one plain group.
  List<TestScheduleGroup> groups() {
    final out = <TestScheduleGroup>[];
    var current = <int>[];
    for (var i = 0; i < rows.length; i++) {
      current.add(i);
      if (rows[i].kind == 'MAJOR') {
        out.add(TestScheduleGroup(TestScheduleGroupKind.block, current));
        current = <int>[];
      }
    }
    if (current.isNotEmpty) {
      final sprint = current.every(
        (i) => rows[i].kind == 'FULL' || rows[i].kind == 'SUBJECT',
      );
      out.add(
        TestScheduleGroup(
          sprint && out.isNotEmpty
              ? TestScheduleGroupKind.sprint
              : TestScheduleGroupKind.rest,
          current,
        ),
      );
    }
    return out;
  }

  Map<String, dynamic> toJson() => {
    'title': title,
    'subtitle': subtitle,
    'subjects': subjects,
    'rows': rows.map((r) => r.toJson()).toList(),
  };
}

enum TestScheduleGroupKind { block, sprint, rest }

/// A run of consecutive tests (indexes into [TestScheduleModel.rows]).
class TestScheduleGroup {
  const TestScheduleGroup(this.kind, this.indexes);

  final TestScheduleGroupKind kind;
  final List<int> indexes;
}
