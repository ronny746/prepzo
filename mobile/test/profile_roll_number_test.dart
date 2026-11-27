import 'package:flutter_test/flutter_test.dart';
import 'package:lms/features/profile/data/models/profile_details.dart';

void main() {
  test('roll number comes from metadata.rollNo, where the server keeps it', () {
    final p = ProfileDetails.fromJson({
      '_id': 'u1',
      'firstName': 'A',
      'metadata': {'rollNo': '399600'},
    });
    expect(p.rollNumber, '399600');
  });
}
