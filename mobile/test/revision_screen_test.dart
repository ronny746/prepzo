import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/features/revision/data/revision_repository.dart';
import 'package:lms/features/revision/presentation/revision_screen.dart';
import 'package:lms/l10n/app_localizations.dart';

class _Auth extends Cubit<AuthState> implements AuthBloc {
  _Auth() : super(const AuthState());

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _Repo implements RevisionRepository {
  String studentClass = '';

  @override
  Future<RevisionData> getMyRevision(String token) async =>
      RevisionData.fromJson({
        'studentClass': studentClass,
        'classKey': studentClass == 'Class 10' ? 'CLASS_10' : null,
        if (studentClass == 'Class 10') ...{
          'exams': [
            {
              '_id': 'e1',
              'title': 'Class 10 Maths Chapter 1: Real Numbers',
              'totalQuestions': 25,
              'totalMarks': 25,
              'settings': {'durationMinutes': 30},
              'revisionSubject': 'MATHS',
            },
            {
              '_id': 'e2',
              'title': 'Class 10 Science Chapter 1: Chemical Reactions',
              'revisionSubject': 'SCIENCE',
            },
          ],
          'materials': [
            {
              '_id': 'm1',
              'title': 'Class 10 Science Chapter 1: Chemical Reactions (Notes)',
              'type': 'NOTES',
              'fileUrl': '/api/v1/resources/stream/m1',
              'revisionSubject': 'SCIENCE',
            },
          ],
        },
      });

  @override
  Future<void> saveClass(
    String token,
    String value, {
    bool leaveNursing = false,
  }) async => studentClass = value;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// A nursing student without a plan: one unit open, one closed, notes locked.
class _NursingRepo extends _Repo {
  bool nursing = false;
  bool? left;

  @override
  Future<void> saveNursingGoal(String token) async => nursing = true;

  @override
  Future<void> saveClass(
    String token,
    String value, {
    bool leaveNursing = false,
  }) async {
    left = leaveNursing;
    nursing = false;
    studentClass = value;
  }

  @override
  Future<RevisionData> getMyRevision(String token) async {
    if (!nursing) return super.getMyRevision(token);
    Map<String, dynamic> at(String unit, String chapter, int n) => {
      'title': 'MSN Chapter $n: $chapter',
      'revisionSubject': 'MEDICAL_SURGICAL',
      'revisionSection': unit,
      'revisionChapter': chapter,
      'revisionOrder': n,
    };
    return RevisionData.fromJson({
      'classKey': 'NURSING',
      'exams': [
        {'_id': 'e1', ...at('Cardiovascular System', 'Hypertension', 1)},
        {'_id': 'e2', ...at('Nervous System', 'Stroke', 2)},
      ],
      'materials': [
        {
          '_id': 'm1',
          ...at('Cardiovascular System', 'Hypertension', 1),
          'type': 'NOTES',
          'fileUrl': '/api/v1/resources/stream/m1',
          'locked': true,
        },
      ],
    });
  }
}

void main() {
  testWidgets('nursing goal: units, locked notes, and back to a class', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(720, 1440);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    final repo = _NursingRepo();
    await tester.pumpWidget(
      BlocProvider<AuthBloc>(
        create: (_) => _Auth(),
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          onGenerateRoute: (s) => MaterialPageRoute(
            builder: (_) => Scaffold(body: Text('route ${s.name}')),
          ),
          home: RevisionScreen(repository: repo),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Nursing Officer (NORCET)'));
    await tester.pumpAndSettle();
    expect(find.text('Medical Surgical Nursing'), findsOneWidget);
    expect(find.text('Chapter 1: Hypertension'), findsOneWidget);
    expect(find.text('Chapter 2: Stroke'), findsNothing);

    // Closing the first unit and opening the second.
    await tester.tap(find.text('Cardiovascular System'));
    await tester.pumpAndSettle();
    expect(find.text('Chapter 1: Hypertension'), findsNothing);
    await tester.tap(find.text('Nervous System'));
    await tester.pumpAndSettle();
    expect(find.text('Chapter 2: Stroke'), findsOneWidget);
    await tester.tap(find.text('Cardiovascular System'));
    await tester.pumpAndSettle();

    // A locked note explains itself and leads to the courses.
    await tester.tap(find.text('Notes'));
    await tester.pumpAndSettle();
    expect(find.text('Notes are locked'), findsOneWidget);
    await tester.tap(find.text('See courses'));
    await tester.pumpAndSettle();
    expect(find.text('route /courses'), findsOneWidget);
    Navigator.of(tester.element(find.text('route /courses'))).pop();
    await tester.pumpAndSettle();

    // Picking a class leaves the nursing goal.
    await tester.tap(find.text('Nursing'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Class 10'));
    await tester.pumpAndSettle();
    expect(repo.left, isTrue);
    expect(find.text('Chapter 1: Real Numbers'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'opened from the nursing course with another goal: asks to switch',
    (tester) async {
      final repo = _NursingRepo()..studentClass = 'Class 10';
      await tester.pumpWidget(
        BlocProvider<AuthBloc>(
          create: (_) => _Auth(),
          child: MaterialApp(
            theme: AppTheme.lightTheme,
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: RevisionScreen(repository: repo, forNursing: true),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Chapter 1: Real Numbers'), findsNothing);
      expect(repo.nursing, isFalse);
      await tester.tap(find.text('Switch goal to Nursing'));
      await tester.pumpAndSettle();
      expect(find.text('Chapter 1: Hypertension'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('pick a class, then see its content by subject', (tester) async {
    tester.view.physicalSize = const Size(720, 1440);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      BlocProvider<AuthBloc>(
        create: (_) => _Auth(),
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: RevisionScreen(repository: _Repo()),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Maths'), findsNothing);

    await tester.tap(find.text('Class 10'));
    await tester.pumpAndSettle();
    expect(find.text('Chapter 1: Real Numbers'), findsOneWidget);
    expect(find.text('Notes'), findsNothing);

    // Notes and test of the same chapter share one card.
    await tester.tap(find.text('Science'));
    await tester.pumpAndSettle();
    expect(find.text('Chapter 1: Chemical Reactions'), findsOneWidget);
    expect(find.text('Notes'), findsOneWidget);
    expect(find.text('Start test'), findsOneWidget);

    // The class button opens the list; picking a class reloads the page.
    await tester.tap(find.text('Class 10'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Class 9'));
    await tester.pumpAndSettle();
    expect(find.text('Science'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
