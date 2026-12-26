import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/resources/data/models/resource.dart';

/// Where an item sits inside its subject, as saved by the admin. Older items
/// have none of this and are placed by their title instead.
typedef RevisionPlace = ({String section, String chapter, int? order});

/// The student's Revision section from `GET /revision`: revision tests and
/// materials for the class (or the nursing goal) saved on the profile.
/// [classKey] is null when the profile has neither.
class RevisionData {
  const RevisionData({
    required this.classKey,
    required this.exams,
    required this.materials,
    this.studentClass = '',
    this.subjects = const {},
    this.places = const {},
    this.lockedIds = const {},
  });

  final String? classKey;
  final List<ExamModel> exams;
  final List<Resource> materials;

  /// Class text saved on the profile; may be set while [classKey] is null
  /// (a class that has no Revision section).
  final String studentClass;

  /// Subject key by test/material id. Items without one are in no subject.
  final Map<String, String> subjects;

  /// Saved position by test/material id.
  final Map<String, RevisionPlace> places;

  /// Materials the student's plan does not include; listed but not openable.
  final Set<String> lockedIds;

  /// Content key and saved goal of nursing students.
  static const nursing = 'NURSING';
  bool get isNursing => classKey == nursing;

  /// Tab order on the Revision screen; [otherSubject] holds untagged items.
  static const subjectOrder = [
    'MATHS',
    'SCIENCE',
    'PHYSICS',
    'CHEMISTRY',
    'BIOLOGY',
    'NURSING_FUNDAMENTALS',
    'MEDICAL_SURGICAL',
    'CHILD_HEALTH',
    'COMMUNITY_HEALTH',
    'OBSTETRICS_GYNAECOLOGY',
    'PHARMACOLOGY',
    'MENTAL_HEALTH',
    'ANATOMY_PHYSIOLOGY',
    'NURSING_RESEARCH',
    'NURSING_MANAGEMENT',
    'EMERGENCY_NURSING',
    'NUTRITION',
    'MICROBIOLOGY',
    'GENERAL_KNOWLEDGE',
    otherSubject,
  ];
  static const otherSubject = 'OTHER';

  /// The tab a saved subject belongs to; anything unknown is [otherSubject].
  static String subjectTab(String? subject) =>
      subjectOrder.contains(subject) ? subject! : otherSubject;

  String _subjectOf(String id) => subjectTab(subjects[id]);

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
    final items = [...exams, ...materials].whereType<Map<String, dynamic>>();
    return RevisionData(
      studentClass: json['studentClass']?.toString() ?? '',
      subjects: {
        for (final item in items)
          if (item['revisionSubject'] != null)
            item['_id'].toString(): item['revisionSubject'].toString(),
      },
      places: {
        for (final item in items)
          item['_id'].toString(): (
            section: item['revisionSection']?.toString() ?? '',
            chapter: item['revisionChapter']?.toString() ?? '',
            order: (item['revisionOrder'] as num?)?.toInt(),
          ),
      },
      lockedIds: {
        for (final item in items)
          if (item['locked'] == true) item['_id'].toString(),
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
