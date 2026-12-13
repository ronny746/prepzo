import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/utils/student_class.dart';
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

  test('items are grouped into subject tabs, untagged ones under Other', () {
    final data = RevisionData.fromJson({
      'classKey': 'CLASS_10',
      'studentClass': 'Class 10',
      'exams': [
        {'_id': 'e1', 'title': 'Science test', 'revisionSubject': 'SCIENCE'},
        {'_id': 'e2', 'title': 'Maths test', 'revisionSubject': 'MATHS'},
        {'_id': 'e3', 'title': 'No subject'},
      ],
      'materials': [
        {'_id': 'm1', 'title': 'Maths notes', 'revisionSubject': 'MATHS'},
      ],
    });
    expect(data.subjectTabs, ['MATHS', 'SCIENCE', 'OTHER']);
    expect(data.examsIn('MATHS').single.id, 'e2');
    expect(data.materialsIn('MATHS').single.id, 'm1');
    expect(data.materialsIn('SCIENCE'), isEmpty);
    expect(data.examsIn('OTHER').single.id, 'e3');
  });

  test('older free-text classes map to a class option', () {
    expect(toStudentClass('11th'), 'Class 11');
    expect(toStudentClass('12th Repeater'), 'Dropper');
    expect(toStudentClass('10'), 'Class 10');
    expect(toStudentClass('Class IX'), 'Class 9');
    expect(toStudentClass(''), isNull);
  });
}
