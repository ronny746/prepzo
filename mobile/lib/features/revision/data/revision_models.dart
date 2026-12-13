import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/resources/data/models/resource.dart';

/// The student's Revision section from `GET /revision`: revision tests and
/// materials for the class saved on the profile. [classKey] is null when the
/// profile has no recognisable class.
class RevisionData {
  const RevisionData({
    required this.classKey,
    required this.exams,
    required this.materials,
    this.studentClass = '',
    this.subjects = const {},
  });

  final String? classKey;
  final List<ExamModel> exams;
  final List<Resource> materials;

  /// Class text saved on the profile; may be set while [classKey] is null
  /// (a class that has no Revision section).
  final String studentClass;

  /// Subject key by test/material id. Items without one are in no subject.
  final Map<String, String> subjects;

  /// Tab order on the Revision screen; [otherSubject] holds untagged items.
  static const subjectOrder = [
    'MATHS',
    'SCIENCE',
    'PHYSICS',
    'CHEMISTRY',
    'BIOLOGY',
    otherSubject,
  ];
  static const otherSubject = 'OTHER';

  String _subjectOf(String id) {
    final s = subjects[id];
    return subjectOrder.contains(s) ? s! : otherSubject;
  }

  /// Subjects that have at least one test or material.
  List<String> get subjectTabs {
    final used = {
      ...exams.map((e) => _subjectOf(e.id)),
      ...materials.map((m) => _subjectOf(m.id)),
    };
    return subjectOrder.where(used.contains).toList();
  }

  List<ExamModel> examsIn(String subject) =>
      exams.where((e) => _subjectOf(e.id) == subject).toList();

  List<Resource> materialsIn(String subject) =>
      materials.where((m) => _subjectOf(m.id) == subject).toList();

  factory RevisionData.fromJson(Map<String, dynamic> json) {
    final exams = json['exams'] is List ? json['exams'] as List : const [];
    final materials = json['materials'] is List
        ? json['materials'] as List
        : const [];
    final key = json['classKey']?.toString();
    return RevisionData(
      studentClass: json['studentClass']?.toString() ?? '',
      subjects: {
        for (final item in [
          ...exams,
          ...materials,
        ].whereType<Map<String, dynamic>>())
          if (item['revisionSubject'] != null)
            item['_id'].toString(): item['revisionSubject'].toString(),
      },
      classKey: (key == null || key.isEmpty) ? null : key,
      exams: exams
          .whereType<Map<String, dynamic>>()
          .map(ExamModel.fromJson)
          .toList(),
      materials: materials
          .whereType<Map<String, dynamic>>()
          .map(Resource.fromJson)
          .toList(),
    );
  }
}
