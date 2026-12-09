import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/revision/data/revision_models.dart';

void main() {
  test('revision payload parses tests and materials', () {
    final data = RevisionData.fromJson({
      'classKey': 'CLASS_11',
      'exams': [
        {
          '_id': 'e1',
          'title': '11 Revision Set 1',
          'totalQuestions': 75,
          'totalMarks': 300,
          'settings': {'durationMinutes': 180},
          'submissionStatus': 'NOT_STARTED',
        },
      ],
      'materials': [
        {
          '_id': 'm1',
          'title': 'Equilibrium notes',
          'type': 'NOTES',
          'fileUrl': 'https://x/y.pdf',
          'folderPath': '/',
        },
      ],
    });
    expect(data.classKey, 'CLASS_11');
    expect(data.exams.single.title, '11 Revision Set 1');
    expect(data.exams.single.totalQuestions, 75);
    expect(data.materials.single.fileUrl, 'https://x/y.pdf');
  });

  test('no class on the profile gives an empty section', () {
    final data = RevisionData.fromJson({
      'classKey': null,
      'exams': [],
      'materials': [],
    });
    expect(data.classKey, isNull);
    expect(data.exams, isEmpty);
    expect(data.materials, isEmpty);
  });
}
