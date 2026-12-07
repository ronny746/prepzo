// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get courseLoadFailed => 'Could not load course details.';

  @override
  String get courseRetry => 'Retry';

  @override
  String get courseEnrollFailed => 'Enrollment failed. Please try again.';

  @override
  String get examLoadFailedTitle => 'Couldn\'t load your exams';

  @override
  String get examLoadFailedMessage =>
      'Something went wrong while loading your exams. Check your connection and pull down to retry.';

  @override
  String get notificationDetailTitle => 'Notification Details';

  @override
  String get profileUpdateFailed => 'Failed to update profile.';

  @override
  String get profileAvatarUploadFailed =>
      'Your profile was saved, but the photo could not be uploaded.';

  @override
  String get studyPdfLoadFailed =>
      'Could not load this document. Check your connection and try again.';

  @override
  String get plannerDefaultTitle => 'Test Series Schedule';

  @override
  String get plannerAllDone => 'All tests in this series are done.';

  @override
  String plannerShowAll(int count) {
    return 'Show full schedule ($count tests)';
  }

  @override
  String get plannerShowLess => 'Show less';

  @override
  String get plannerCompleted => 'Completed';

  @override
  String get plannerNextLabel => 'Next test';

  @override
  String get plannerNextBadge => 'Next';

  @override
  String get plannerToday => 'today';

  @override
  String get plannerTomorrow => 'tomorrow';

  @override
  String plannerInDays(int n) {
    return 'in $n days';
  }

  @override
  String plannerProgress(int done, int total) {
    return '$done of $total tests done';
  }

  @override
  String get plannerKindMinor => 'Minor test';

  @override
  String get plannerKindMinorWhat => 'a few chapters of each subject';

  @override
  String get plannerKindMajor => 'Major test';

  @override
  String get plannerKindMajorWhat =>
      'everything from the minor tests before it';

  @override
  String get plannerKindFull => 'FST';

  @override
  String get plannerKindFullWhat => 'full-syllabus NEET mock test';

  @override
  String get plannerKindSubject => 'Full subject test';

  @override
  String get plannerKindSubjectWhat => 'one complete subject';

  @override
  String plannerBlockTitle(int n) {
    return 'Block $n';
  }

  @override
  String plannerBlockNote(int n, String major) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n chapter tests',
      one: '1 chapter test',
    );
    return '$_temp0, then $major';
  }

  @override
  String get plannerRestTitle => 'Tests';

  @override
  String get plannerSprintTitle => 'Final sprint';

  @override
  String plannerSprintNote(int n) {
    return '$n full-syllabus and full-subject tests';
  }

  @override
  String get plannerBlockNow => 'Now';

  @override
  String get couponLabel => 'Have a coupon code?';

  @override
  String get couponHint => 'Enter coupon code';

  @override
  String get couponApply => 'Apply';

  @override
  String get couponRemove => 'Remove';

  @override
  String couponSaved(String code, String amount) {
    return '$code applied · you save ₹$amount';
  }

  @override
  String get couponCheckFailed =>
      'Could not check the coupon. Please try again.';

  @override
  String get couponEnrolFree => 'Enrol free with coupon';

  @override
  String get couponEnrolledFree => 'Coupon applied. You are enrolled!';
}
