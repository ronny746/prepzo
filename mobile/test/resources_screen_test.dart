import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/network/api_exception.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/features/resources/data/models/study_test.dart';
import 'package:lms/features/resources/data/repositories/resources_repository.dart';
import 'package:lms/features/resources/presentation/cubit/resources_cubit.dart';
import 'package:lms/features/resources/presentation/screens/resources_screen.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/l10n/app_localizations.dart';

class _Auth extends Cubit<AuthState> implements AuthBloc {
  _Auth() : super(const AuthState());

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

const _batches = [
  BatchModel(
    id: 'n',
    name: 'Nursing batch',
    courseTargetExam: RevisionData.nursing,
  ),
  BatchModel(id: 'j', name: 'JEE batch', courseTargetExam: 'IIT-JEE'),
];

Resource _note(String title, String path, int order) => Resource.fromJson({
  '_id': title,
  'title': title,
  'type': 'NOTES',
  'folderPath': path,
  'batchIds': ['n'],
  'revisionOrder': order,
});

StudyTest _test(String title, String path, String batch, {int? order}) =>
    StudyTest.fromJson({
      '_id': title,
      'title': title,
      'folderPath': path,
      'batchIds': [batch],
      'revisionOrder': order,
      'totalQuestions': 53,
      'totalMarks': 53,
      'settings': {'durationMinutes': 53},
    });

class _Repo implements ResourcesRepository {
  _Repo({this.notesError, this.tests = const []});

  final ApiException? notesError;
  final List<StudyTest> tests;

  @override
  Future<List<Resource>> getResources(String token) async {
    if (notesError != null) throw notesError!;
    return [
      _note('Fundamentals Chapter 2: Oxygen', '/Fundamentals/', 2),
      _note('Fundamentals Chapter 1: CPR', '/Fundamentals/', 1),
      _note('Medical Chapter 1: Heart', '/Adult/Cardio/', 1),
    ];
  }

  @override
  Future<List<BatchModel>> getMyBatches(String token) async => _batches;

  @override
  Future<List<StudyTest>> getStudyTests(String token) async => tests;
}

void main() {
  late AppLocalizations l;

  Future<ResourcesScreenState> pump(WidgetTester tester, _Repo repo) async {
    l = await AppLocalizations.delegate.load(const Locale('en'));
    final cubit = ResourcesCubit(resourcesRepository: repo);
    // The signed-out test user has no token, so load with one here.
    await tester.pumpWidget(
      MultiBlocProvider(
        providers: [
          BlocProvider<AuthBloc>(create: (_) => _Auth()),
          BlocProvider<ResourcesCubit>.value(value: cubit),
        ],
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const ResourcesScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await cubit.loadResources('token');
    await tester.pumpAndSettle();
    return tester.state(find.byType(ResourcesScreen));
  }

  Future<void> tap(WidgetTester tester, String text) async {
    await tester.ensureVisible(find.text(text));
    await tester.tap(find.text(text));
    await tester.pumpAndSettle();
  }

  testWidgets('a course shows folders, and in them chapters with their tests', (
    tester,
  ) async {
    final screen = await pump(
      tester,
      _Repo(
        tests: [
          _test('Fundamentals Chapter 1: CPR', '/Fundamentals/', 'n', order: 1),
          _test('Josh Chapter Test · Amines', '/Chapter Tests/', 'j'),
        ],
      ),
    );
    // Server order, not alphabetical; the JEE folder is not here.
    expect(
      tester.getTopLeft(find.text('Fundamentals')).dx,
      lessThan(tester.getTopLeft(find.text('Adult')).dx),
    );
    expect(find.text(l.studyItemCount(3)), findsOneWidget);
    expect(find.text('Chapter Tests'), findsNothing);

    await tap(tester, 'Fundamentals');
    // Notes by chapter on one tab, tests on the other.
    expect(find.text('CPR'), findsOneWidget);
    expect(
      tester.getTopLeft(find.text('CPR')).dy,
      lessThan(tester.getTopLeft(find.text('Oxygen')).dy),
    );
    await tap(tester, l.studyTabCount(l.studyTestsTab, 1));
    expect(find.text('CPR'), findsOneWidget);
    expect(find.text('Oxygen'), findsNothing);
    expect(screen.goUp(), isTrue);
    await tester.pumpAndSettle();
    await tap(tester, 'Adult');
    await tap(tester, 'Cardio');
    // Only notes here: no tabs, and the Tests choice does not hide them.
    expect(find.text('Heart'), findsOneWidget);
    expect(find.text(l.studyNotesTab), findsOneWidget);
    screen.goUp();
    await tester.pumpAndSettle();
    expect(find.text('Heart'), findsNothing);
    expect(find.text('Cardio'), findsOneWidget);
    screen.goUp();
    await tester.pumpAndSettle();
    expect(screen.goUp(), isFalse);

    await tap(tester, 'JEE batch');
    await tap(tester, 'Chapter Tests');
    expect(find.text('Josh Chapter Test · Amines'), findsOneWidget);
  });

  testWidgets('a plan without notes still shows its tests', (tester) async {
    final refused = ApiException('no plan', statusCode: 403);
    await pump(
      tester,
      _Repo(
        notesError: refused,
        tests: [_test('Josh Chapter Test · Amines', '/Chapter Tests/', 'j')],
      ),
    );
    await tap(tester, 'JEE batch');
    expect(find.text('Chapter Tests'), findsOneWidget);
  });

  test('without notes and tests the plan message stays', () async {
    final cubit = ResourcesCubit(
      resourcesRepository: _Repo(
        notesError: ApiException('no plan', statusCode: 403),
      ),
    );
    await cubit.loadResources('token');
    expect(cubit.state.locked, isTrue);
  });
}
