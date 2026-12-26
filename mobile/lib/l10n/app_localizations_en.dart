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

  @override
  String get courseOpenNotesTests => 'Notes & Tests';

  @override
  String get studyEmptyTitle => 'No materials in this section';

  @override
  String get studyEmptyBody => 'Study notes and lectures will appear here.';

  @override
  String get studyShared => 'All Resources';

  @override
  String get studySharedHint => 'For every student';

  @override
  String get studyFolders => 'Folders';

  @override
  String get studyNotesTab => 'Notes';

  @override
  String get studyTestsTab => 'Tests';

  @override
  String studyTabCount(String label, int count) {
    return '$label ($count)';
  }

  @override
  String studyItemCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count items',
      one: '1 item',
    );
    return '$_temp0';
  }

  @override
  String get revisionTitle => 'Revision';

  @override
  String revisionChapterTitle(int number, String name) {
    return 'Chapter $number: $name';
  }

  @override
  String get revisionNotes => 'Notes';

  @override
  String get revisionVideo => 'Video';

  @override
  String get revisionTest => 'Test';

  @override
  String get revisionTileSubtitle => 'Class tests & notes';

  @override
  String get revisionClass11 => 'Class 11';

  @override
  String get revisionClass12 => 'Class 12';

  @override
  String get revisionDropper => 'Dropper';

  @override
  String get revisionNoClass =>
      'Choose your class or goal to see its revision tests and notes.';

  @override
  String get revisionLoadFailed =>
      'Could not load revision. Check your internet and try again.';

  @override
  String get revisionRetry => 'Try again';

  @override
  String get revisionOtherGoal =>
      'Your goal is set to another exam. Switch it to Nursing to see the notes and tests of this course.';

  @override
  String get revisionSwitchToNursing => 'Switch goal to Nursing';

  @override
  String get revisionStart => 'Start test';

  @override
  String get revisionResume => 'Resume';

  @override
  String get revisionViewResult => 'View result';

  @override
  String get revisionNotOpen => 'Not open now';

  @override
  String revisionTestMeta(int questions, String marks, int minutes) {
    return '$questions Qs · $marks marks · $minutes min';
  }

  @override
  String revisionScore(String score, String total) {
    return 'Score: $score / $total';
  }

  @override
  String get revisionClass10 => 'Class 10';

  @override
  String get studentClass9 => 'Class 9';

  @override
  String get studentClassDropper => '12th Pass / Dropper';

  @override
  String get profileClassLabel => 'Class';

  @override
  String get profileClassHint => 'Select your class';

  @override
  String get revisionSubjectMaths => 'Maths';

  @override
  String get revisionSubjectScience => 'Science';

  @override
  String get revisionSubjectPhysics => 'Physics';

  @override
  String get revisionSubjectChemistry => 'Chemistry';

  @override
  String get revisionSubjectBiology => 'Biology';

  @override
  String get revisionSubjectNursingFundamentals => 'Fundamentals of Nursing';

  @override
  String get revisionSubjectMedicalSurgical => 'Medical Surgical Nursing';

  @override
  String get revisionSubjectChildHealth => 'Child Health Nursing';

  @override
  String get revisionSubjectCommunityHealth => 'Community Health Nursing';

  @override
  String get revisionSubjectObstetrics => 'Obstetrics & Gynaecology';

  @override
  String get revisionSubjectPharmacology => 'Pharmacology';

  @override
  String get revisionSubjectMentalHealth => 'Mental Health Nursing';

  @override
  String get revisionSubjectAnatomy => 'Anatomy & Physiology';

  @override
  String get revisionSubjectNursingResearch => 'Research & Statistics';

  @override
  String get revisionSubjectNursingManagement => 'Nursing Management';

  @override
  String get revisionSubjectEmergencyNursing => 'Emergency & Critical Care';

  @override
  String get revisionSubjectNutrition => 'Nutrition & Biochemistry';

  @override
  String get revisionSubjectMicrobiology => 'Microbiology & Pathology';

  @override
  String get revisionSubjectGeneralKnowledge => 'GK & Aptitude';

  @override
  String get revisionNursing => 'Nursing';

  @override
  String get revisionNursingGoal => 'Nursing Officer (NORCET)';

  @override
  String get revisionUnitChapters => 'Chapters';

  @override
  String revisionChapterCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count chapters',
      one: '1 chapter',
    );
    return '$_temp0';
  }

  @override
  String get revisionLockedTitle => 'Notes are locked';

  @override
  String get revisionLockedBody =>
      'Notes are for students with a course plan that includes study materials. Choose a course to unlock them.';

  @override
  String get revisionLocked => 'Locked';

  @override
  String get revisionSeeCourses => 'See courses';

  @override
  String get revisionSubjectOther => 'Other';

  @override
  String revisionNoClassContent(String className) {
    return 'There is no revision content for $className yet.';
  }

  @override
  String get revisionChangeClass => 'Change class';

  @override
  String get revisionClassSaveFailed =>
      'Could not save your class. Please try again.';

  @override
  String get homeTools => 'Quick access';

  @override
  String get homeToolDpp => 'DPP';

  @override
  String get homeToolCourses => 'Courses';

  @override
  String get homeToolLive => 'Live class';

  @override
  String get homeToolDoubt => 'Ask doubt';

  @override
  String get homeToolAttendance => 'Attendance';

  @override
  String get homeToolFees => 'Fees';

  @override
  String get homeActiveTest => 'Active test';

  @override
  String get homePerformance => 'My performance';

  @override
  String get homeViewDetails => 'View details';

  @override
  String get homeViewAll => 'View all';

  @override
  String get homeLiveNow => 'Ongoing Live Classes';

  @override
  String get homeCourseEnrolled => 'Enrolled';

  @override
  String get homeCourseStudy => 'Continue studying';

  @override
  String get homeCourseView => 'View course';

  @override
  String get homeCourseFree => 'Free';

  @override
  String homeCourseOff(String percent) {
    return '$percent% OFF';
  }

  @override
  String homeCoursePrice(String amount) {
    return '₹$amount';
  }

  @override
  String get homeOverallAccuracy => 'Overall accuracy';

  @override
  String homeCorrectOf(int correct, int attempted) {
    return '$correct of $attempted answers correct';
  }

  @override
  String get homeSubjectAccuracy => 'Accuracy by subject';

  @override
  String get homeSubjectAccuracyEmpty =>
      'Submit your first test to see accuracy by subject.';

  @override
  String get homeKpiExams => 'Tests';

  @override
  String get homeKpiDpps => 'DPPs';

  @override
  String get homeKpiPapers => 'Practice papers';

  @override
  String get homePerformanceEmpty => 'Performance will appear here';

  @override
  String get homePerformanceEmptyHint =>
      'Complete a test to see your accuracy and subject results.';

  @override
  String get analysisTitle => 'Test result';

  @override
  String get analysisLoadFailed =>
      'Could not load the result. Please try again.';

  @override
  String get analysisCorrect => 'Correct';

  @override
  String get analysisWrong => 'Wrong';

  @override
  String get analysisSkipped => 'Skipped';

  @override
  String get analysisNotMarked => 'Not marked';

  @override
  String get analysisAccuracy => 'Accuracy';

  @override
  String get analysisTime => 'Time on questions';

  @override
  String get analysisSubjects => 'Subjects';

  @override
  String get analysisTopics => 'Topics';

  @override
  String get analysisDifficulty => 'Difficulty';

  @override
  String get analysisQuestions => 'Questions and solutions';

  @override
  String get analysisAll => 'All';

  @override
  String get analysisEasy => 'Easy';

  @override
  String get analysisMediumLevel => 'Medium';

  @override
  String get analysisHard => 'Hard';

  @override
  String get analysisStrong => 'Strong';

  @override
  String get analysisWeak => 'Weak';

  @override
  String get analysisNotAttempted => 'Not attempted';

  @override
  String get analysisShowLess => 'Show less';

  @override
  String get analysisNoQuestions => 'No questions here.';

  @override
  String analysisQuestionNumber(int number) {
    return 'Question $number';
  }

  @override
  String analysisSubmittedOn(String date) {
    return 'Submitted on $date';
  }

  @override
  String analysisAutoSubmittedOn(String date) {
    return 'Submitted automatically on $date';
  }

  @override
  String analysisOutOf(String total) {
    return 'out of $total marks';
  }

  @override
  String analysisMarks(String score, String total) {
    return '$score / $total marks';
  }

  @override
  String analysisPercent(int percent) {
    return '$percent% accuracy';
  }

  @override
  String analysisAccuracyOf(int percent, int correct, int answered) {
    return '$percent% ($correct of $answered answered)';
  }

  @override
  String analysisCounts(int correct, int wrong, int skipped) {
    return '$correct correct · $wrong wrong · $skipped skipped';
  }

  @override
  String analysisShowAllTopics(int count) {
    return 'Show all $count topics';
  }

  @override
  String analysisSeconds(int s) {
    return '${s}s';
  }

  @override
  String analysisMinutes(int m, int s) {
    return '${m}m ${s}s';
  }

  @override
  String analysisHours(int h, int m) {
    return '${h}h ${m}m';
  }

  @override
  String get analysisYourAnswer => 'Your answer';

  @override
  String get analysisCorrectAnswer => 'Correct answer';

  @override
  String get analysisSolution => 'Solution';

  @override
  String get practiceOwnTitle => 'Practise on your own';

  @override
  String get practiceOwnBody =>
      'Choose a chapter or a test you have taken. Each answer is checked at once, with its solution.';

  @override
  String get practiceStart => 'Start practice';

  @override
  String get practiceStartFailed =>
      'Could not start the practice. Please try again.';

  @override
  String get practiceLoadFailed =>
      'Could not load the chapters. Check your internet and try again.';

  @override
  String get practiceNothingYet =>
      'There is nothing to practise yet. Submit a test and its questions will appear here.';

  @override
  String get practiceChooseSubject => 'Subject';

  @override
  String get practiceChooseChapter => 'Chapter or test';

  @override
  String get practiceHowMany => 'Number of questions';

  @override
  String get practiceReview => 'Review';

  @override
  String get practiceResume => 'Resume';

  @override
  String get practiceInProgress => 'In progress';

  @override
  String get practiceClose => 'Close';

  @override
  String get practiceSeeSolutions => 'See solutions';

  @override
  String get analysisPractise => 'Practise wrong and skipped questions';

  @override
  String practiceQuestionCount(int count) {
    return '$count questions';
  }

  @override
  String practiceMistakesOnly(int count) {
    return 'Only wrong and skipped ($count)';
  }

  @override
  String practiceDoneTitle(int correct, int total) {
    return '$correct of $total correct';
  }

  @override
  String practiceScore(int score, int total) {
    return 'Score: $score out of $total';
  }

  @override
  String practiceCorrectAnswer(String answer) {
    return 'Correct answer: $answer';
  }
}
