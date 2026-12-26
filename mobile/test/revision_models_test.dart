import 'package:flutter_test/flutter_test.dart';
import 'package:lms/core/utils/student_class.dart';
import 'package:lms/features/revision/data/revision_chapter.dart';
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

  test('notes and tests of one chapter are grouped, in chapter order', () {
    final data = RevisionData.fromJson({
      'classKey': 'CLASS_10',
      'exams': [
        {'_id': 'e0', 'title': '11 Revision Set 1'},
        {'_id': 'e10', 'title': 'Class 10 Maths Chapter 10: Circles'},
        {'_id': 'e1', 'title': 'Class 10 Maths Ch 1: Real Numbers'},
      ],
      'materials': [
        {
          '_id': 'm1',
          'title': 'Class 10 Maths Chapter 1: Real Numbers (Notes)',
        },
        {'_id': 'm2', 'title': 'Notes'},
      ],
    });
    final chapters = groupByChapter(
      data.exams,
      data.materials,
      places: data.places,
    ).single.chapters;
    expect(chapters.map((c) => c.number), [1, 10, null, null]);
    expect(chapters.map((c) => c.name), [
      'Real Numbers',
      'Circles',
      '11 Revision Set 1',
      'Notes',
    ]);
    expect(chapters.first.tests.single.id, 'e1');
    expect(chapters.first.materials.single.id, 'm1');
  });

  test('nursing content follows the saved unit and position', () {
    Map<String, dynamic> item(String id, String unit, String chapter, int? n) =>
        {
          '_id': id,
          'title': 'MSN Chapter $n: $id',
          'revisionSubject': 'MEDICAL_SURGICAL',
          'revisionSection': unit,
          'revisionChapter': chapter,
          'revisionOrder': n,
        };
    final data = RevisionData.fromJson({
      'classKey': 'NURSING',
      'exams': [
        item('t10', 'Nerves', 'Stroke', 10),
        item('t2', 'Heart', 'Angina', 2),
        {'_id': 'new', 'title': 'New: Angina'},
      ],
      'materials': [
        {...item('n2', 'Heart', 'Angina', 2), 'locked': true},
        item('n1', 'Heart', 'Hypertension', 1),
        item('n2b', 'Heart', 'Angina', 2),
      ],
    });
    expect(data.isNursing, isTrue);
    expect(data.lockedIds, {'n2'});
    final units = groupByChapter(
      data.exams,
      data.materials,
      places: data.places,
    );
    expect(units.map((u) => u.name), ['Heart', 'Nerves']);
    expect(units.first.chapters.map((c) => c.name), ['Hypertension', 'Angina']);
    expect(units.first.chapters.last.materials.length, 2);
    expect(units.first.chapters.last.tests.map((t) => t.id), ['t2', 'new']);
  });

  test('older free-text classes map to a class option', () {
    expect(toStudentClass('11th'), 'Class 11');
    expect(toStudentClass('12th Repeater'), 'Dropper');
    expect(toStudentClass('10'), 'Class 10');
    expect(toStudentClass('Class IX'), 'Class 9');
    expect(toStudentClass(''), isNull);
  });
}
