import 'package:lms/features/exams/data/models/exams_models.dart';

/// A test of a bought course, shown in a folder of the Study tab.
class StudyTest {
  const StudyTest({
    required this.exam,
    required this.folderPath,
    required this.batchIds,
    this.order,
  });

  factory StudyTest.fromJson(Map<String, dynamic> json) => StudyTest(
    exam: ExamModel.fromJson(json),
    folderPath: json['folderPath']?.toString() ?? '/',
    batchIds: [
      for (final id in json['batchIds'] as List? ?? const []) id.toString(),
    ],
    order: (json['revisionOrder'] as num?)?.toInt(),
  );

  final ExamModel exam;
  final String folderPath;
  final List<String> batchIds;

  /// Chapter position in its folder; notes of the same chapter share it.
  final int? order;

  bool get isDone =>
      exam.submissionStatus == 'SUBMITTED' ||
      exam.submissionStatus == 'AUTO_SUBMITTED';

  /// Open now; a test already started can be resumed after its end time.
  bool get canPlay {
    if (exam.submissionStatus == 'IN_PROGRESS') return true;
    final now = DateTime.now();
    return (exam.startTime == null || !now.isBefore(exam.startTime!)) &&
        (exam.endTime == null || !now.isAfter(exam.endTime!));
  }
}
