import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/courses/data/models/course_model.dart';
import 'package:lms/features/courses/data/models/test_schedule_model.dart';
import 'package:lms/features/courses/presentation/widgets/test_schedule_planner.dart';
import 'package:lms/l10n/app_localizations.dart';

Map<String, dynamic> scheduleJson() => {
  'title': 'Prepzo NEET Test Series 2027',
  'subtitle': 'Class XII Passed · Target NEET 2027',
  'subjects': ['Physics', 'Chemistry', 'Botany', 'Zoology'],
  'rows': [
    // Out of order on purpose: the model sorts by date.
    {
      'date': '2026-12-26T18:30:00.000Z',
      'testType': 'Major-1',
      'kind': 'MAJOR',
      'syllabus': ['Syllabus of Minor 1, 2 and 3'],
    },
    {
      'date': '2026-12-10T00:00:00.000Z',
      'testType': 'Minor-1',
      'kind': 'MINOR',
      'syllabus': [
        'Kinematics',
        'Mole concept',
        'Living world',
        'Animal Kingdom',
      ],
    },
    {
      'date': '2026-12-13T00:00:00.000Z',
      'testType': 'Minor-2',
      'kind': 'MINOR',
      'syllabus': ['Laws of motion', 'Atom', 'Plant Kingdom', 'Animal tissue'],
    },
    {'date': 'bad', 'testType': 'Broken'},
    {
      'date': '2027-03-06T00:00:00.000Z',
      'testType': 'FST-1',
      'kind': 'FULL',
      'syllabus': ['Full NEET syllabus'],
    },
    {
      'date': '2027-03-13T00:00:00.000Z',
      'testType': 'Full Physics Test',
      'kind': 'SUBJECT',
      'syllabus': ['Complete Physics syllabus'],
    },
  ],
};

void main() {
  test('schedule rows parse, sort by IST date and skip broken rows', () {
    final s = TestScheduleModel.fromJson(scheduleJson())!;
    expect(s.rows.map((r) => r.testType).toList(), [
      'Minor-1',
      'Minor-2',
      'Major-1',
      'FST-1',
      'Full Physics Test',
    ]);
    // 26 Dec 18:30 UTC is 27 Dec in India.
    expect(s.rows[2].date, DateTime(2026, 12, 27));
    expect(s.rows[0].isMerged, isFalse);
    expect(s.rows[2].isMerged, isTrue);
    expect(s.countOf('MINOR'), 2);
  });

  test('next test is the first one on or after today', () {
    final s = TestScheduleModel.fromJson(scheduleJson())!;
    expect(s.nextIndex(DateTime(2026, 12, 1)), 0);
    expect(s.nextIndex(DateTime(2026, 12, 13)), 1);
    expect(s.nextIndex(DateTime(2026, 12, 14)), 2);
    expect(s.nextIndex(DateTime(2027, 5, 1)), -1);
  });

  test('a course without a planner has a null testSchedule', () {
    expect(
      CourseModel.fromJson({'_id': 'c1', 'name': 'NEET'}).testSchedule,
      isNull,
    );
    expect(
      CourseModel.fromJson({
        '_id': 'c1',
        'name': 'NEET',
        'testSchedule': {'rows': []},
      }).testSchedule,
      isNull,
    );
    final c = CourseModel.fromJson({
      '_id': 'c1',
      'name': 'NEET',
      'testSchedule': scheduleJson(),
    });
    expect(c.testSchedule!.rows.length, 5);
  });

  testWidgets('planner shows the next tests and expands to the full schedule', (
    tester,
  ) async {
    final s = TestScheduleModel.fromJson(scheduleJson())!;
    await tester.pumpWidget(
      MaterialApp(
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: TestSchedulePlanner(
              schedule: s,
              now: DateTime(2026, 12, 12),
            ),
          ),
        ),
      ),
    );
    expect(find.text('Prepzo NEET Test Series 2027'), findsOneWidget);
    expect(find.textContaining('Next test: Minor-2'), findsOneWidget);
    // Collapsed: starts at the next test, so Minor-1 (done) is hidden.
    expect(find.text('Minor-1'), findsNothing);
    expect(find.text('Full Physics Test'), findsOneWidget);
    final showAll = find.text('Show full schedule (5 tests)');
    await tester.ensureVisible(showAll);
    await tester.pumpAndSettle();
    await tester.tap(showAll);
    await tester.pump();
    expect(find.text('Minor-1'), findsOneWidget);
    expect(find.text('Show less'), findsOneWidget);
  });
}
