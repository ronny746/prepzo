import 'package:lms/core/network/api_client.dart';
import 'package:lms/features/revision/data/revision_models.dart';

/// Loads the signed-in student's Revision section.
class RevisionRepository {
  RevisionRepository({ApiClient? apiClient})
    : _apiClient = apiClient ?? ApiClient();

  final ApiClient _apiClient;

  Future<RevisionData> getMyRevision(String token) async {
    final response = await _apiClient.get('/revision', token: token);
    final data = response['data'];
    return RevisionData.fromJson(
      data is Map<String, dynamic> ? data : const <String, dynamic>{},
    );
  }

  /// Saves the class on the profile. The server merges metadata, so nothing
  /// else on the profile changes. [leaveNursing] also replaces the nursing goal,
  /// which would otherwise still decide the content. The goal may not be empty:
  /// the website then takes the profile for an unfinished sign-up.
  Future<void> saveClass(
    String token,
    String studentClass, {
    bool leaveNursing = false,
  }) async {
    await _apiClient.put(
      '/users/me',
      token: token,
      data: {
        'metadata': {
          'studentClass': studentClass,
          'class': studentClass,
          if (leaveNursing)
            'targetExam': const {'Class 9', 'Class 10'}.contains(studentClass)
                ? 'FOUNDATION-9-10'
                : 'BOARDS-11-12',
        },
      },
    );
  }

  /// Makes nursing the student's goal, so Revision shows nursing content.
  Future<void> saveNursingGoal(String token) async {
    await _apiClient.put(
      '/users/me',
      token: token,
      data: {
        'metadata': {'targetExam': RevisionData.nursing},
      },
    );
  }
}
