import 'package:lms/features/revision/data/revision_models.dart';

/// A revision chapter or submitted test the student can practise from.
class PracticeSource {
  const PracticeSource({
    required this.examId,
    required this.title,
    required this.totalQuestions,
    this.subject = RevisionData.otherSubject,
    this.mistakes = 0,
  });

  final String examId;
  final String title;
  final int totalQuestions;

  /// Revision subject key; [RevisionData.otherSubject] for tests without one.
  final String subject;

  /// Wrong and skipped questions in the submitted test; 0 if not taken.
  final int mistakes;

  factory PracticeSource.fromJson(Map<dynamic, dynamic> json) => PracticeSource(
    examId: json['examId'].toString(),
    title: json['title']?.toString() ?? '',
    totalQuestions: (json['totalQuestions'] as num?)?.toInt() ?? 0,
    subject: RevisionData.subjectTab(json['subject']?.toString()),
    mistakes: (json['mistakes'] as num?)?.toInt() ?? 0,
  );
}
