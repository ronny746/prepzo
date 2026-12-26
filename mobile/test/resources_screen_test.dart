import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/features/resources/data/repositories/resources_repository.dart';
import 'package:lms/features/resources/presentation/cubit/resources_cubit.dart';
import 'package:lms/features/resources/presentation/screens/resources_screen.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:lms/routes/app_router.dart';

class _Auth extends Cubit<AuthState> implements AuthBloc {
  _Auth() : super(const AuthState());

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _Repo implements ResourcesRepository {
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// The real cubit with a ready state instead of a server load.
class _Cubit extends ResourcesCubit {
  _Cubit(this.resources) : super(resourcesRepository: _Repo());

  final List<Resource> resources;

  @override
  Future<void> loadResources(String token) async => emit(
    ResourcesState(
      status: ResourcesStatus.success,
      resources: resources,
      myBatches: const [
        BatchModel(
          id: 'n',
          name: 'Nursing batch',
          courseTargetExam: RevisionData.nursing,
        ),
        BatchModel(id: 'j', name: 'JEE batch', courseTargetExam: 'JEE'),
      ],
      selectedSection: 'n',
    ),
  );
}

void main() {
  late AppLocalizations l;
  RouteSettings? opened;

  Future<void> pump(WidgetTester tester, List<Resource> resources) async {
    opened = null;
    l = await AppLocalizations.delegate.load(const Locale('en'));
    await tester.pumpWidget(
      MultiBlocProvider(
        providers: [
          BlocProvider<AuthBloc>(create: (_) => _Auth()),
          BlocProvider<ResourcesCubit>(create: (_) => _Cubit(resources)),
        ],
        child: MaterialApp(
          theme: AppTheme.lightTheme,
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          supportedLocales: AppLocalizations.supportedLocales,
          home: const ResourcesScreen(),
          onGenerateRoute: (settings) {
            opened = settings;
            return MaterialPageRoute<void>(builder: (_) => const SizedBox());
          },
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('the nursing batch opens its notes; another batch does not', (
    tester,
  ) async {
    await pump(tester, const []);
    expect(find.text('No materials in this section'), findsNothing);

    await tester.tap(find.text('JEE batch'));
    await tester.pumpAndSettle();
    expect(find.text(l.courseOpenNotesTests), findsNothing);
    expect(find.text('No materials in this section'), findsOneWidget);

    await tester.tap(find.text('Nursing batch'));
    await tester.pumpAndSettle();
    await tester.tap(find.text(l.courseOpenNotesTests));
    await tester.pumpAndSettle();
    expect(opened?.name, AppRoutes.revision);
    expect(opened?.arguments, RevisionData.nursing);
  });

  testWidgets('an empty folder of the nursing batch keeps the way back', (
    tester,
  ) async {
    await pump(tester, [
      Resource.fromJson({
        '_id': 'f',
        'title': 'Handouts',
        'type': 'FOLDER',
        'folderPath': '/',
        'batchId': 'n',
      }),
    ]);
    expect(find.text(l.courseOpenNotesTests), findsOneWidget);

    await tester.ensureVisible(find.text('Handouts'));
    await tester.tap(find.text('Handouts'));
    await tester.pumpAndSettle();
    expect(find.text(l.courseOpenNotesTests), findsNothing);

    await tester.tap(find.text('Root'));
    await tester.pumpAndSettle();
    expect(find.text(l.courseOpenNotesTests), findsOneWidget);
  });
}
