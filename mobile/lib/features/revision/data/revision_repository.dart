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
}
