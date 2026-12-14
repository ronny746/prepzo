import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/data/models/practice_source.dart';
import 'package:lms/features/exams/presentation/widgets/analysis_question_card.dart';
import 'package:lms/l10n/app_localizations.dart';

void main() {
  test('a practice source reads the server fields', () {
    final s = PracticeSource.fromJson({
      'examId': 'e1',
      'title': 'Class 10 Maths Chapter 1: Real Numbers',
      'totalQuestions': 50,
      'mistakes': 7,
    });
    expect((s.examId, s.totalQuestions, s.mistakes), ('e1', 50, 7));
  });

  testWidgets('a plain question shows boxed options and the answer marks', (
    tester,
  ) async {
    final q = ExamAnalysisDetailModel.fromJson({
      '_id': 'q1',
      'type': 'MCQ',
      'questionText': 'K<sub>p</sub> for this reaction is',
      'options': [
        {'_id': 'a', 'text': 'one', 'isCorrect': true},
        {'_id': 'b', 'text': 'two', 'isCorrect': false},
      ],
      'userAnswer': {'selectedOptionId': 'b', 'status': 'ANSWERED'},
      'attempted': true,
      'isCorrect': false,
      'marksObtained': -1,
      'explanation': 'Because.',
    });
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.lightTheme,
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: AnalysisQuestionCard(number: 6, question: q),
          ),
        ),
      ),
    );
    expect(find.byIcon(Icons.check_rounded), findsOneWidget);
    expect(find.byIcon(Icons.close_rounded), findsOneWidget);
    expect(find.text('Your answer'), findsOneWidget);
    expect(find.text('Solution'), findsOneWidget);
    expect(find.text('Wrong (-1)'), findsOneWidget);
  });
}
