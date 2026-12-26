import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/network/api_exception.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/features/resources/data/models/study_test.dart';
import 'package:lms/features/resources/data/repositories/resources_repository.dart';

enum ResourcesStatus { initial, loading, success, failure }

class ResourcesState extends Equatable {
  const ResourcesState({
    this.status = ResourcesStatus.initial,
    this.resources = const [],
    this.tests = const [],
    this.myBatches = const [],
    this.selectedSection = 'global',
    this.error,
    this.locked = false,
  });

  final ResourcesStatus status;
  final List<Resource> resources;
  final List<StudyTest> tests;
  final List<BatchModel> myBatches;
  final String selectedSection; // 'global' or batch ID
  final String? error;

  /// The server refused (403): the student's courses do not include study
  /// material. Shown as a friendly "not in your plan" state, not an error.
  final bool locked;

  ResourcesState copyWith({
    ResourcesStatus? status,
    List<Resource>? resources,
    List<StudyTest>? tests,
    List<BatchModel>? myBatches,
    String? selectedSection,
    String? error,
    bool locked = false,
  }) {
    return ResourcesState(
      status: status ?? this.status,
      resources: resources ?? this.resources,
      tests: tests ?? this.tests,
      myBatches: myBatches ?? this.myBatches,
      selectedSection: selectedSection ?? this.selectedSection,
      error: error,
      locked: locked,
    );
  }

  @override
  List<Object?> get props => [
    status,
    resources,
    tests,
    myBatches,
    selectedSection,
    error,
    locked,
  ];
}

class ResourcesCubit extends Cubit<ResourcesState> {
  ResourcesCubit({required ResourcesRepository resourcesRepository})
    : _resourcesRepository = resourcesRepository,
      super(const ResourcesState());

  final ResourcesRepository _resourcesRepository;

  Future<void> loadResources(String token) async {
    final firstLoad = state.status == ResourcesStatus.initial;
    emit(state.copyWith(status: ResourcesStatus.loading));
    try {
      // A plan without study material (403) may still have tests to show.
      ApiException? refused;
      final results = await Future.wait([
        _resourcesRepository.getResources(token).catchError((Object e) {
          if (e is! ApiException || e.statusCode != 403) throw e;
          refused = e;
          return <Resource>[];
        }),
        // The batch chips are optional: their failure must not hide the
        // materials themselves.
        if (token.isNotEmpty)
          _resourcesRepository
              .getMyBatches(token)
              .catchError((Object _) => <BatchModel>[])
        else
          Future.value(<BatchModel>[]),
        // Tests are extra too: without them the notes still show.
        if (token.isNotEmpty)
          _resourcesRepository
              .getStudyTests(token)
              .catchError((Object _) => <StudyTest>[])
        else
          Future.value(<StudyTest>[]),
      ]);

      final resources = results[0] as List<Resource>;
      final batches = results[1] as List<BatchModel>;
      final tests = results[2] as List<StudyTest>;
      if (refused != null && tests.isEmpty) throw refused!;

      // A refresh keeps the chosen course.
      String defaultSection = state.selectedSection;
      final keepsShared =
          !firstLoad &&
          defaultSection == 'global' &&
          resources.any((r) => r.isShared);
      if (batches.isEmpty) {
        defaultSection = 'global';
      } else if (!keepsShared && !batches.any((b) => b.id == defaultSection)) {
        defaultSection = batches[0].id;
      }

      emit(
        state.copyWith(
          status: ResourcesStatus.success,
          resources: resources,
          tests: tests,
          myBatches: batches,
          selectedSection: defaultSection,
        ),
      );
    } on ApiException catch (e) {
      emit(
        state.copyWith(
          status: ResourcesStatus.failure,
          error: e.message,
          locked: e.statusCode == 403,
        ),
      );
    } catch (e) {
      emit(
        state.copyWith(status: ResourcesStatus.failure, error: e.toString()),
      );
    }
  }

  void setSelectedSection(String sectionId) {
    emit(state.copyWith(selectedSection: sectionId));
  }
}
