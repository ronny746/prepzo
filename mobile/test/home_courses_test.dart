import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/courses/data/models/course_model.dart';
import 'package:lms/features/courses/presentation/cubit/courses_cubit.dart';
import 'package:lms/features/courses/presentation/cubit/courses_state.dart';
import 'package:lms/features/dashboard/presentation/widgets/home_courses.dart';
import 'package:lms/features/dashboard/presentation/widgets/home_slider.dart';
import 'package:lms/l10n/app_localizations.dart';

class _Auth extends Cubit<AuthState> implements AuthBloc {
  _Auth() : super(const AuthState());

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _Courses extends Cubit<CoursesState> implements CoursesCubit {
  _Courses(super.initialState);

  @override
  Future<void> loadCoursesAndBatches(String token) async {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

const _nursing = CourseModel(
  id: 'n',
  name: 'Nursing Officer (NORCET) Course for all Nursing Exams',
  subtitle: 'Chapter-wise notes and tests for Nursing Officer exams.',
  fee: 999,
);
const _jee = CourseModel(
  id: 'j',
  name: ' Josh Test Series: JEE Main 2027 with full length mocks',
  fee: 99999,
  actualFee: 199999,
  features: ['117 tests: chapter tests, part tests and full mocks'],
);

void main() {
  test('own courses come first, and none is listed twice', () {
    const batches = [
      BatchModel(id: 'b1', name: 'Batch', courseId: 'j'),
      BatchModel(id: 'b2', name: 'Batch 2', courseId: 'j'),
      BatchModel(id: 'b3', name: 'Old', courseId: 'x', courseName: 'Old one'),
      BatchModel(id: 'b4', name: 'No course'),
      BatchModel(id: 'b5', name: 'No course either'),
    ];
    final items = homeCourses(const [_nursing, _jee, _nursing], batches);
    expect(items.map((i) => (i.course.id, i.batchId)), [
      ('j', 'b1'),
      ('x', 'b3'),
      ('', 'b4'),
      ('', 'b5'),
      ('n', null),
    ]);
  });

  Future<void> pump(
    WidgetTester tester,
    CoursesState state, {
    double text = 1,
  }) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MultiBlocProvider(
        providers: [
          BlocProvider<AuthBloc>(create: (_) => _Auth()),
          BlocProvider<CoursesCubit>(create: (_) => _Courses(state)),
        ],
        child: MaterialApp(
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: TextScaler.linear(text)),
            child: child!,
          ),
          home: const Scaffold(
            body: SingleChildScrollView(
              child: HomeCoursesSlider(header: Text('Courses')),
            ),
          ),
        ),
      ),
    );
  }

  for (final text in [1.0, 1.5, 2.5]) {
    testWidgets('slides from an own course to one on sale, text x$text', (
      tester,
    ) async {
      await pump(
        tester,
        const CoursesState(
          status: CoursesStatus.success,
          courses: [_jee, _nursing],
          myBatches: [BatchModel(id: 'b', name: 'B', courseId: 'n')],
        ),
        text: text,
      );
      expect(find.text('Continue studying'), findsOneWidget);
      expect(find.text('Enrolled'), findsOneWidget);
      expect(find.text('View course'), findsNothing);
      expect(tester.getSize(find.byType(PageView)).width, 320);

      await tester.drag(find.byType(PageView), const Offset(-300, 0));
      await tester.pumpAndSettle();
      expect(find.text('View course'), findsOneWidget);
      expect(find.text('₹99999'), findsOneWidget);
      expect(find.text('50% OFF'), findsOneWidget);
    });
  }

  testWidgets('nothing is shown when there are no courses', (tester) async {
    await pump(tester, const CoursesState(status: CoursesStatus.success));
    expect(find.text('Courses'), findsNothing);
  });

  testWidgets('auto play moves on and returns to the first page', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: HomeSlider(
          itemCount: 2,
          height: 100,
          autoPlay: true,
          itemBuilder: (_, i) => Text('page $i'),
        ),
      ),
    );
    expect(find.text('page 0'), findsOneWidget);
    for (final page in [1, 0]) {
      await tester.pump(const Duration(seconds: 5));
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      await tester.pump();
      expect(find.text('page $page'), findsOneWidget);
    }
    await tester.pumpWidget(const SizedBox());
  });
}
