import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/widgets/exam_analysis_view.dart';
import 'package:lms/l10n/app_localizations.dart';

Map<String, dynamic> _stats(int total, int correct, int wrong) => {
  'totalQuestions': total,
  'attempted': correct + wrong,
  'correct': correct,
  'wrong': wrong,
  'totalMarks': total,
  'score': correct,
};

void main() {
  test('accuracy counts answered questions only', () {
    final s = ExamAnalysisStatsModel.fromJson(_stats(13, 2, 0));
    expect(s.answeredAccuracy, 100);
    expect(s.skipped, 11);
    expect(topicLevelOf(s), TopicLevel.strong);
    final none = ExamAnalysisStatsModel.fromJson(_stats(15, 0, 0));
    expect(none.answeredAccuracy, isNull);
    expect(topicLevelOf(none), TopicLevel.notAttempted);
    expect(
      topicLevelOf(ExamAnalysisStatsModel.fromJson(_stats(3, 1, 2))),
      TopicLevel.weak,
    );
  });

  testWidgets('result page shows score, counts and topics unfolded', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(720, 2800);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final analysis = ParentExamAnalysisModel.fromJson({
      'examTitle': 'Class 10 Science Chapter 1: Chemical Reactions',
      'score': 2,
      'totalMarks': 50,
      'totalTime': 260000,
      'timingStats': {'totalSeconds': 374},
      'submittedAt': '2026-12-13T16:00:43.133Z',
      'submission': {'status': 'SUBMITTED'},
      'subjectStats': {'Science': _stats(50, 2, 0)},
      'topicStats': {
        'Not touched': _stats(15, 0, 0),
        'Equations': _stats(13, 2, 0),
        'Corrosion': _stats(6, 0, 2),
      },
      'difficultyStats': {'Easy': _stats(24, 2, 0), 'Hard': _stats(0, 0, 0)},
    });
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme,
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(body: ExamAnalysisView(analysis: analysis)),
      ),
    );
    expect(find.text('Chemical Reactions'), findsOneWidget);
    expect(find.text('100% (2 of 2 answered)'), findsOneWidget);
    expect(find.text('6m 14s'), findsOneWidget);
    expect(find.text('Hard'), findsNothing);
    // Weak first, not attempted last.
    final y = [
      for (final t in ['Corrosion', 'Equations', 'Not touched'])
        tester.getTopLeft(find.text(t)).dy,
    ];
    expect(y[0] < y[1] && y[1] < y[2], isTrue);
    expect(tester.takeException(), isNull);
  });
}
