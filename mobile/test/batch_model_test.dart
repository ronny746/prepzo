import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/revision/data/revision_models.dart';

void main() {
  test('a batch knows the goal of its course', () {
    final nursing = BatchModel.fromJson({
      '_id': 'b1',
      'name': 'Batch 1',
      'courseId': {'_id': 'c1', 'name': 'Course', 'targetExam': 'NURSING'},
    });
    expect(nursing.courseTargetExam, RevisionData.nursing);
  });

  test('a batch without a course goal has none', () {
    final plain = BatchModel.fromJson({
      '_id': 'b2',
      'name': 'Batch 2',
      'courseId': 'c2',
    });
    expect(plain.courseTargetExam, isNull);
  });
}
