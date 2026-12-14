/// A revision chapter or submitted test the student can practise from.
class PracticeSource {
  const PracticeSource({
    required this.examId,
    required this.title,
    required this.totalQuestions,
    this.mistakes = 0,
  });

  final String examId;
  final String title;
  final int totalQuestions;

  /// Wrong and skipped questions in the submitted test; 0 if not taken.
  final int mistakes;

  factory PracticeSource.fromJson(Map<dynamic, dynamic> json) => PracticeSource(
    examId: json['examId'].toString(),
    title: json['title']?.toString() ?? '',
    totalQuestions: (json['totalQuestions'] as num?)?.toInt() ?? 0,
    mistakes: (json['mistakes'] as num?)?.toInt() ?? 0,
  );
}
