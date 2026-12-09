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
  });

  final String? classKey;
  final List<ExamModel> exams;
  final List<Resource> materials;

  factory RevisionData.fromJson(Map<String, dynamic> json) {
    final exams = json['exams'] is List ? json['exams'] as List : const [];
    final materials = json['materials'] is List
        ? json['materials'] as List
        : const [];
    final key = json['classKey']?.toString();
    return RevisionData(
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
