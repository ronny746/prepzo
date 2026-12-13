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
              'title': 'Science Ch 1 test',
              'revisionSubject': 'SCIENCE',
            },
          ],
          'materials': [
            {
              '_id': 'm1',
              'title': 'Science Ch 1 notes',
              'type': 'NOTES',
              'fileUrl': '/api/v1/resources/stream/m1',
              'revisionSubject': 'SCIENCE',
            },
          ],
        },
      });

  @override
  Future<void> saveClass(String token, String value) async =>
      studentClass = value;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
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
    expect(find.text('Real Numbers'), findsOneWidget);
    expect(find.text('Class 10 Maths Chapter 1'), findsOneWidget);
    expect(find.text('Science Ch 1 test'), findsNothing);

    await tester.tap(find.text('Science'));
    await tester.pumpAndSettle();
    expect(find.text('Science Ch 1 test'), findsOneWidget);

    await tester.tap(find.text('Materials (1)'));
    await tester.pumpAndSettle();
    expect(find.text('Science Ch 1 notes'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
