import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/models/practice_source.dart';
import 'package:lms/features/exams/data/repositories/exams_repository.dart';
import 'package:lms/features/exams/presentation/widgets/start_practice.dart';
import 'package:lms/l10n/app_localizations.dart';

class _Auth extends Cubit<AuthState> implements AuthBloc {
  _Auth() : super(const AuthState());

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _Repo implements ExamsRepository {
  _Repo(this.rows);

  final List<Map<String, Object?>> rows;
  String? startedExam;

  @override
  Future<List<PracticeSource>> getPracticeSources(String token) async =>
      rows.map(PracticeSource.fromJson).toList();

  @override
  dynamic noSuchMethod(Invocation invocation) {
    if (invocation.memberName == #startSelfPractice) {
      startedExam = invocation.namedArguments[#examId] as String;
      throw StateError('stop before the player opens');
    }
    return super.noSuchMethod(invocation);
  }
}

Map<String, Object?> _row(String id, String title, String? subject) => {
  'examId': id,
  'title': title,
  'subject': subject,
  'totalQuestions': 20,
};

void main() {
  late AppLocalizations l;

  Future<_Repo> open(
    WidgetTester tester,
    List<Map<String, Object?>> rows,
  ) async {
    l = await AppLocalizations.delegate.load(const Locale('en'));
    final repo = _Repo(rows);
    await tester.pumpWidget(
      MultiRepositoryProvider(
        providers: [RepositoryProvider<ExamsRepository>.value(value: repo)],
        child: BlocProvider<AuthBloc>(
          create: (_) => _Auth(),
          child: MaterialApp(
            theme: AppTheme.lightTheme,
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: Scaffold(
              body: Builder(
                builder: (context) => TextButton(
                  onPressed: () => showStartPracticeSheet(context),
                  child: const Text('open'),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();
    return repo;
  }

  testWidgets('choosing a subject lists and starts only its chapters', (
    tester,
  ) async {
    final repo = await open(tester, [
      _row('f1', 'Fundamentals Chapter 1: CPR', 'NURSING_FUNDAMENTALS'),
      _row('p2', 'Pharmacology Chapter 2: CNS Drugs', 'PHARMACOLOGY'),
      _row('x', 'My old test', ''),
      _row('s', 'Class 10 Science Chapter 1: Acids', 'SCIENCE'),
    ]);
    // The student's own first subject opens, not an old test's subject.
    expect(find.text('CPR'), findsOneWidget);
    expect(find.text('CNS Drugs'), findsNothing);

    await tester.tap(find.text('CPR'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text(l.revisionSubjectOther));
    await tester.tap(find.text(l.revisionSubjectOther));
    await tester.pumpAndSettle();
    expect(find.text('My old test'), findsOneWidget);

    await tester.ensureVisible(find.text(l.revisionSubjectPharmacology));
    await tester.tap(find.text(l.revisionSubjectPharmacology));
    await tester.pumpAndSettle();
    expect(find.text('CPR'), findsNothing);
    expect(find.text('CNS Drugs'), findsOneWidget);

    await tester.tap(find.text(l.practiceStart));
    await tester.pumpAndSettle();
    expect(repo.startedExam, 'p2');
  });

  testWidgets('fits a small phone with large text', (tester) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await open(tester, [
      {
        ..._row('f1', 'Fundamentals Chapter 1: CPR', 'NURSING_FUNDAMENTALS'),
        'mistakes': 5,
      },
      _row('p2', 'Pharmacology Chapter 2: CNS Drugs', 'PHARMACOLOGY'),
    ]);
    expect(tester.takeException(), isNull);
    expect(find.text(l.practiceStart).hitTestable(), findsOneWidget);
  });

  testWidgets('one subject needs no subject choice', (tester) async {
    await open(tester, [
      _row('c', 'Class 11 Chapter 1: Equilibrium', 'CHEMISTRY'),
    ]);
    expect(find.text('Equilibrium'), findsOneWidget);
    expect(find.text(l.practiceChooseSubject), findsNothing);
  });
}
