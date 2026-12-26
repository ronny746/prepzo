import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('en')];

  /// No description provided for @courseLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load course details.'**
  String get courseLoadFailed;

  /// No description provided for @courseRetry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get courseRetry;

  /// No description provided for @courseEnrollFailed.
  ///
  /// In en, this message translates to:
  /// **'Enrollment failed. Please try again.'**
  String get courseEnrollFailed;

  /// No description provided for @examLoadFailedTitle.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load your exams'**
  String get examLoadFailedTitle;

  /// No description provided for @examLoadFailedMessage.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong while loading your exams. Check your connection and pull down to retry.'**
  String get examLoadFailedMessage;

  /// No description provided for @notificationDetailTitle.
  ///
  /// In en, this message translates to:
  /// **'Notification Details'**
  String get notificationDetailTitle;

  /// No description provided for @profileUpdateFailed.
  ///
  /// In en, this message translates to:
  /// **'Failed to update profile.'**
  String get profileUpdateFailed;

  /// No description provided for @profileAvatarUploadFailed.
  ///
  /// In en, this message translates to:
  /// **'Your profile was saved, but the photo could not be uploaded.'**
  String get profileAvatarUploadFailed;

  /// No description provided for @studyPdfLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load this document. Check your connection and try again.'**
  String get studyPdfLoadFailed;

  /// No description provided for @plannerDefaultTitle.
  ///
  /// In en, this message translates to:
  /// **'Test Series Schedule'**
  String get plannerDefaultTitle;

  /// No description provided for @plannerAllDone.
  ///
  /// In en, this message translates to:
  /// **'All tests in this series are done.'**
  String get plannerAllDone;

  /// No description provided for @plannerShowAll.
  ///
  /// In en, this message translates to:
  /// **'Show full schedule ({count} tests)'**
  String plannerShowAll(int count);

  /// No description provided for @plannerShowLess.
  ///
  /// In en, this message translates to:
  /// **'Show less'**
  String get plannerShowLess;

  /// No description provided for @plannerCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get plannerCompleted;

  /// No description provided for @plannerNextLabel.
  ///
  /// In en, this message translates to:
  /// **'Next test'**
  String get plannerNextLabel;

  /// No description provided for @plannerNextBadge.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get plannerNextBadge;

  /// No description provided for @plannerToday.
  ///
  /// In en, this message translates to:
  /// **'today'**
  String get plannerToday;

  /// No description provided for @plannerTomorrow.
  ///
  /// In en, this message translates to:
  /// **'tomorrow'**
  String get plannerTomorrow;

  /// No description provided for @plannerInDays.
  ///
  /// In en, this message translates to:
  /// **'in {n} days'**
  String plannerInDays(int n);

  /// No description provided for @plannerProgress.
  ///
  /// In en, this message translates to:
  /// **'{done} of {total} tests done'**
  String plannerProgress(int done, int total);

  /// No description provided for @plannerKindMinor.
  ///
  /// In en, this message translates to:
  /// **'Minor test'**
  String get plannerKindMinor;

  /// No description provided for @plannerKindMinorWhat.
  ///
  /// In en, this message translates to:
  /// **'a few chapters of each subject'**
  String get plannerKindMinorWhat;

  /// No description provided for @plannerKindMajor.
  ///
  /// In en, this message translates to:
  /// **'Major test'**
  String get plannerKindMajor;

  /// No description provided for @plannerKindMajorWhat.
  ///
  /// In en, this message translates to:
  /// **'everything from the minor tests before it'**
  String get plannerKindMajorWhat;

  /// No description provided for @plannerKindFull.
  ///
  /// In en, this message translates to:
  /// **'FST'**
  String get plannerKindFull;

  /// No description provided for @plannerKindFullWhat.
  ///
  /// In en, this message translates to:
  /// **'full-syllabus NEET mock test'**
  String get plannerKindFullWhat;

  /// No description provided for @plannerKindSubject.
  ///
  /// In en, this message translates to:
  /// **'Full subject test'**
  String get plannerKindSubject;

  /// No description provided for @plannerKindSubjectWhat.
  ///
  /// In en, this message translates to:
  /// **'one complete subject'**
  String get plannerKindSubjectWhat;

  /// No description provided for @plannerBlockTitle.
  ///
  /// In en, this message translates to:
  /// **'Block {n}'**
  String plannerBlockTitle(int n);

  /// No description provided for @plannerBlockNote.
  ///
  /// In en, this message translates to:
  /// **'{n, plural, =1{1 chapter test} other{{n} chapter tests}}, then {major}'**
  String plannerBlockNote(int n, String major);

  /// No description provided for @plannerRestTitle.
  ///
  /// In en, this message translates to:
  /// **'Tests'**
  String get plannerRestTitle;

  /// No description provided for @plannerSprintTitle.
  ///
  /// In en, this message translates to:
  /// **'Final sprint'**
  String get plannerSprintTitle;

  /// No description provided for @plannerSprintNote.
  ///
  /// In en, this message translates to:
  /// **'{n} full-syllabus and full-subject tests'**
  String plannerSprintNote(int n);

  /// No description provided for @plannerBlockNow.
  ///
  /// In en, this message translates to:
  /// **'Now'**
  String get plannerBlockNow;

  /// No description provided for @couponLabel.
  ///
  /// In en, this message translates to:
  /// **'Have a coupon code?'**
  String get couponLabel;

  /// No description provided for @couponHint.
  ///
  /// In en, this message translates to:
  /// **'Enter coupon code'**
  String get couponHint;

  /// No description provided for @couponApply.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get couponApply;

  /// No description provided for @couponRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get couponRemove;

  /// No description provided for @couponSaved.
  ///
  /// In en, this message translates to:
  /// **'{code} applied · you save ₹{amount}'**
  String couponSaved(String code, String amount);

  /// No description provided for @couponCheckFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not check the coupon. Please try again.'**
  String get couponCheckFailed;

  /// No description provided for @couponEnrolFree.
  ///
  /// In en, this message translates to:
  /// **'Enrol free with coupon'**
  String get couponEnrolFree;

  /// No description provided for @couponEnrolledFree.
  ///
  /// In en, this message translates to:
  /// **'Coupon applied. You are enrolled!'**
  String get couponEnrolledFree;

  /// No description provided for @courseOpenNotesTests.
  ///
  /// In en, this message translates to:
  /// **'Notes & Tests'**
  String get courseOpenNotesTests;

  /// No description provided for @studyEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No materials in this section'**
  String get studyEmptyTitle;

  /// No description provided for @studyEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Study notes and lectures will appear here.'**
  String get studyEmptyBody;

  /// No description provided for @studyShared.
  ///
  /// In en, this message translates to:
  /// **'All Resources'**
  String get studyShared;

  /// No description provided for @studySharedHint.
  ///
  /// In en, this message translates to:
  /// **'For every student'**
  String get studySharedHint;

  /// No description provided for @studyFolders.
  ///
  /// In en, this message translates to:
  /// **'Folders'**
  String get studyFolders;

  /// No description provided for @studyNotesTab.
  ///
  /// In en, this message translates to:
  /// **'Notes'**
  String get studyNotesTab;

  /// No description provided for @studyTestsTab.
  ///
  /// In en, this message translates to:
  /// **'Tests'**
  String get studyTestsTab;

  /// No description provided for @studyTabCount.
  ///
  /// In en, this message translates to:
  /// **'{label} ({count})'**
  String studyTabCount(String label, int count);

  /// No description provided for @studyItemCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 item} other{{count} items}}'**
  String studyItemCount(int count);

  /// No description provided for @revisionTitle.
  ///
  /// In en, this message translates to:
  /// **'Revision'**
  String get revisionTitle;

  /// No description provided for @revisionChapterTitle.
  ///
  /// In en, this message translates to:
  /// **'Chapter {number}: {name}'**
  String revisionChapterTitle(int number, String name);

  /// No description provided for @revisionNotes.
  ///
  /// In en, this message translates to:
  /// **'Notes'**
  String get revisionNotes;

  /// No description provided for @revisionVideo.
  ///
  /// In en, this message translates to:
  /// **'Video'**
  String get revisionVideo;

  /// No description provided for @revisionTest.
  ///
  /// In en, this message translates to:
  /// **'Test'**
  String get revisionTest;

  /// No description provided for @revisionTileSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Class tests & notes'**
  String get revisionTileSubtitle;

  /// No description provided for @revisionClass11.
  ///
  /// In en, this message translates to:
  /// **'Class 11'**
  String get revisionClass11;

  /// No description provided for @revisionClass12.
  ///
  /// In en, this message translates to:
  /// **'Class 12'**
  String get revisionClass12;

  /// No description provided for @revisionDropper.
  ///
  /// In en, this message translates to:
  /// **'Dropper'**
  String get revisionDropper;

  /// No description provided for @revisionNoClass.
  ///
  /// In en, this message translates to:
  /// **'Choose your class or goal to see its revision tests and notes.'**
  String get revisionNoClass;

  /// No description provided for @revisionLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load revision. Check your internet and try again.'**
  String get revisionLoadFailed;

  /// No description provided for @revisionRetry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get revisionRetry;

  /// No description provided for @revisionOtherGoal.
  ///
  /// In en, this message translates to:
  /// **'Your goal is set to another exam. Switch it to Nursing to see the notes and tests of this course.'**
  String get revisionOtherGoal;

  /// No description provided for @revisionSwitchToNursing.
  ///
  /// In en, this message translates to:
  /// **'Switch goal to Nursing'**
  String get revisionSwitchToNursing;

  /// No description provided for @revisionStart.
  ///
  /// In en, this message translates to:
  /// **'Start test'**
  String get revisionStart;

  /// No description provided for @revisionResume.
  ///
  /// In en, this message translates to:
  /// **'Resume'**
  String get revisionResume;

  /// No description provided for @revisionViewResult.
  ///
  /// In en, this message translates to:
  /// **'View result'**
  String get revisionViewResult;

  /// No description provided for @revisionNotOpen.
  ///
  /// In en, this message translates to:
  /// **'Not open now'**
  String get revisionNotOpen;

  /// No description provided for @revisionTestMeta.
  ///
  /// In en, this message translates to:
  /// **'{questions} Qs · {marks} marks · {minutes} min'**
  String revisionTestMeta(int questions, String marks, int minutes);

  /// No description provided for @revisionScore.
  ///
  /// In en, this message translates to:
  /// **'Score: {score} / {total}'**
  String revisionScore(String score, String total);

  /// No description provided for @revisionClass10.
  ///
  /// In en, this message translates to:
  /// **'Class 10'**
  String get revisionClass10;

  /// No description provided for @studentClass9.
  ///
  /// In en, this message translates to:
  /// **'Class 9'**
  String get studentClass9;

  /// No description provided for @studentClassDropper.
  ///
  /// In en, this message translates to:
  /// **'12th Pass / Dropper'**
  String get studentClassDropper;

  /// No description provided for @profileClassLabel.
  ///
  /// In en, this message translates to:
  /// **'Class'**
  String get profileClassLabel;

  /// No description provided for @profileClassHint.
  ///
  /// In en, this message translates to:
  /// **'Select your class'**
  String get profileClassHint;

  /// No description provided for @revisionSubjectMaths.
  ///
  /// In en, this message translates to:
  /// **'Maths'**
  String get revisionSubjectMaths;

  /// No description provided for @revisionSubjectScience.
  ///
  /// In en, this message translates to:
  /// **'Science'**
  String get revisionSubjectScience;

  /// No description provided for @revisionSubjectPhysics.
  ///
  /// In en, this message translates to:
  /// **'Physics'**
  String get revisionSubjectPhysics;

  /// No description provided for @revisionSubjectChemistry.
  ///
  /// In en, this message translates to:
  /// **'Chemistry'**
  String get revisionSubjectChemistry;

  /// No description provided for @revisionSubjectBiology.
  ///
  /// In en, this message translates to:
  /// **'Biology'**
  String get revisionSubjectBiology;

  /// No description provided for @revisionSubjectNursingFundamentals.
  ///
  /// In en, this message translates to:
  /// **'Fundamentals of Nursing'**
  String get revisionSubjectNursingFundamentals;

  /// No description provided for @revisionSubjectMedicalSurgical.
  ///
  /// In en, this message translates to:
  /// **'Medical Surgical Nursing'**
  String get revisionSubjectMedicalSurgical;

  /// No description provided for @revisionSubjectChildHealth.
  ///
  /// In en, this message translates to:
  /// **'Child Health Nursing'**
  String get revisionSubjectChildHealth;

  /// No description provided for @revisionSubjectCommunityHealth.
  ///
  /// In en, this message translates to:
  /// **'Community Health Nursing'**
  String get revisionSubjectCommunityHealth;

  /// No description provided for @revisionSubjectObstetrics.
  ///
  /// In en, this message translates to:
  /// **'Obstetrics & Gynaecology'**
  String get revisionSubjectObstetrics;

  /// No description provided for @revisionSubjectPharmacology.
  ///
  /// In en, this message translates to:
  /// **'Pharmacology'**
  String get revisionSubjectPharmacology;

  /// No description provided for @revisionSubjectMentalHealth.
  ///
  /// In en, this message translates to:
  /// **'Mental Health Nursing'**
  String get revisionSubjectMentalHealth;

  /// No description provided for @revisionSubjectAnatomy.
  ///
  /// In en, this message translates to:
  /// **'Anatomy & Physiology'**
  String get revisionSubjectAnatomy;

  /// No description provided for @revisionSubjectNursingResearch.
  ///
  /// In en, this message translates to:
  /// **'Research & Statistics'**
  String get revisionSubjectNursingResearch;

  /// No description provided for @revisionSubjectNursingManagement.
  ///
  /// In en, this message translates to:
  /// **'Nursing Management'**
  String get revisionSubjectNursingManagement;

  /// No description provided for @revisionSubjectEmergencyNursing.
  ///
  /// In en, this message translates to:
  /// **'Emergency & Critical Care'**
  String get revisionSubjectEmergencyNursing;

  /// No description provided for @revisionSubjectNutrition.
  ///
  /// In en, this message translates to:
  /// **'Nutrition & Biochemistry'**
  String get revisionSubjectNutrition;

  /// No description provided for @revisionSubjectMicrobiology.
  ///
  /// In en, this message translates to:
  /// **'Microbiology & Pathology'**
  String get revisionSubjectMicrobiology;

  /// No description provided for @revisionSubjectGeneralKnowledge.
  ///
  /// In en, this message translates to:
  /// **'GK & Aptitude'**
  String get revisionSubjectGeneralKnowledge;

  /// No description provided for @revisionNursing.
  ///
  /// In en, this message translates to:
  /// **'Nursing'**
  String get revisionNursing;

  /// No description provided for @revisionNursingGoal.
  ///
  /// In en, this message translates to:
  /// **'Nursing Officer (NORCET)'**
  String get revisionNursingGoal;

  /// No description provided for @revisionUnitChapters.
  ///
  /// In en, this message translates to:
  /// **'Chapters'**
  String get revisionUnitChapters;

  /// No description provided for @revisionChapterCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 chapter} other{{count} chapters}}'**
  String revisionChapterCount(int count);

  /// No description provided for @revisionLockedTitle.
  ///
  /// In en, this message translates to:
  /// **'Notes are locked'**
  String get revisionLockedTitle;

  /// No description provided for @revisionLockedBody.
  ///
  /// In en, this message translates to:
  /// **'Notes are for students with a course plan that includes study materials. Choose a course to unlock them.'**
  String get revisionLockedBody;

  /// No description provided for @revisionLocked.
  ///
  /// In en, this message translates to:
  /// **'Locked'**
  String get revisionLocked;

  /// No description provided for @revisionSeeCourses.
  ///
  /// In en, this message translates to:
  /// **'See courses'**
  String get revisionSeeCourses;

  /// No description provided for @revisionSubjectOther.
  ///
  /// In en, this message translates to:
  /// **'Other'**
  String get revisionSubjectOther;

  /// No description provided for @revisionNoClassContent.
  ///
  /// In en, this message translates to:
  /// **'There is no revision content for {className} yet.'**
  String revisionNoClassContent(String className);

  /// No description provided for @revisionChangeClass.
  ///
  /// In en, this message translates to:
  /// **'Change class'**
  String get revisionChangeClass;

  /// No description provided for @revisionClassSaveFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not save your class. Please try again.'**
  String get revisionClassSaveFailed;

  /// No description provided for @homeTools.
  ///
  /// In en, this message translates to:
  /// **'Quick access'**
  String get homeTools;

  /// No description provided for @homeToolDpp.
  ///
  /// In en, this message translates to:
  /// **'DPP'**
  String get homeToolDpp;

  /// No description provided for @homeToolCourses.
  ///
  /// In en, this message translates to:
  /// **'Courses'**
  String get homeToolCourses;

  /// No description provided for @homeToolLive.
  ///
  /// In en, this message translates to:
  /// **'Live class'**
  String get homeToolLive;

  /// No description provided for @homeToolDoubt.
  ///
  /// In en, this message translates to:
  /// **'Ask doubt'**
  String get homeToolDoubt;

  /// No description provided for @homeToolAttendance.
  ///
  /// In en, this message translates to:
  /// **'Attendance'**
  String get homeToolAttendance;

  /// No description provided for @homeToolFees.
  ///
  /// In en, this message translates to:
  /// **'Fees'**
  String get homeToolFees;

  /// No description provided for @homeActiveTest.
  ///
  /// In en, this message translates to:
  /// **'Active test'**
  String get homeActiveTest;

  /// No description provided for @homePerformance.
  ///
  /// In en, this message translates to:
  /// **'My performance'**
  String get homePerformance;

  /// No description provided for @homeViewDetails.
  ///
  /// In en, this message translates to:
  /// **'View details'**
  String get homeViewDetails;

  /// No description provided for @homeViewAll.
  ///
  /// In en, this message translates to:
  /// **'View all'**
  String get homeViewAll;

  /// No description provided for @homeLiveNow.
  ///
  /// In en, this message translates to:
  /// **'Ongoing Live Classes'**
  String get homeLiveNow;

  /// No description provided for @homeCourseEnrolled.
  ///
  /// In en, this message translates to:
  /// **'Enrolled'**
  String get homeCourseEnrolled;

  /// No description provided for @homeCourseStudy.
  ///
  /// In en, this message translates to:
  /// **'Continue studying'**
  String get homeCourseStudy;

  /// No description provided for @homeCourseView.
  ///
  /// In en, this message translates to:
  /// **'View course'**
  String get homeCourseView;

  /// No description provided for @homeCourseFree.
  ///
  /// In en, this message translates to:
  /// **'Free'**
  String get homeCourseFree;

  /// No description provided for @homeCourseOff.
  ///
  /// In en, this message translates to:
  /// **'{percent}% OFF'**
  String homeCourseOff(String percent);

  /// No description provided for @homeCoursePrice.
  ///
  /// In en, this message translates to:
  /// **'₹{amount}'**
  String homeCoursePrice(String amount);

  /// No description provided for @homeOverallAccuracy.
  ///
  /// In en, this message translates to:
  /// **'Overall accuracy'**
  String get homeOverallAccuracy;

  /// No description provided for @homeCorrectOf.
  ///
  /// In en, this message translates to:
  /// **'{correct} of {attempted} answers correct'**
  String homeCorrectOf(int correct, int attempted);

  /// No description provided for @homeSubjectAccuracy.
  ///
  /// In en, this message translates to:
  /// **'Accuracy by subject'**
  String get homeSubjectAccuracy;

  /// No description provided for @homeSubjectAccuracyEmpty.
  ///
  /// In en, this message translates to:
  /// **'Submit your first test to see accuracy by subject.'**
  String get homeSubjectAccuracyEmpty;

  /// No description provided for @homeKpiExams.
  ///
  /// In en, this message translates to:
  /// **'Tests'**
  String get homeKpiExams;

  /// No description provided for @homeKpiDpps.
  ///
  /// In en, this message translates to:
  /// **'DPPs'**
  String get homeKpiDpps;

  /// No description provided for @homeKpiPapers.
  ///
  /// In en, this message translates to:
  /// **'Practice papers'**
  String get homeKpiPapers;

  /// No description provided for @homePerformanceEmpty.
  ///
  /// In en, this message translates to:
  /// **'Performance will appear here'**
  String get homePerformanceEmpty;

  /// No description provided for @homePerformanceEmptyHint.
  ///
  /// In en, this message translates to:
  /// **'Complete a test to see your accuracy and subject results.'**
  String get homePerformanceEmptyHint;

  /// No description provided for @analysisTitle.
  ///
  /// In en, this message translates to:
  /// **'Test result'**
  String get analysisTitle;

  /// No description provided for @analysisLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load the result. Please try again.'**
  String get analysisLoadFailed;

  /// No description provided for @analysisCorrect.
  ///
  /// In en, this message translates to:
  /// **'Correct'**
  String get analysisCorrect;

  /// No description provided for @analysisWrong.
  ///
  /// In en, this message translates to:
  /// **'Wrong'**
  String get analysisWrong;

  /// No description provided for @analysisSkipped.
  ///
  /// In en, this message translates to:
  /// **'Skipped'**
  String get analysisSkipped;

  /// No description provided for @analysisNotMarked.
  ///
  /// In en, this message translates to:
  /// **'Not marked'**
  String get analysisNotMarked;

  /// No description provided for @analysisAccuracy.
  ///
  /// In en, this message translates to:
  /// **'Accuracy'**
  String get analysisAccuracy;

  /// No description provided for @analysisTime.
  ///
  /// In en, this message translates to:
  /// **'Time on questions'**
  String get analysisTime;

  /// No description provided for @analysisSubjects.
  ///
  /// In en, this message translates to:
  /// **'Subjects'**
  String get analysisSubjects;

  /// No description provided for @analysisTopics.
  ///
  /// In en, this message translates to:
  /// **'Topics'**
  String get analysisTopics;

  /// No description provided for @analysisDifficulty.
  ///
  /// In en, this message translates to:
  /// **'Difficulty'**
  String get analysisDifficulty;

  /// No description provided for @analysisQuestions.
  ///
  /// In en, this message translates to:
  /// **'Questions and solutions'**
  String get analysisQuestions;

  /// No description provided for @analysisAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get analysisAll;

  /// No description provided for @analysisEasy.
  ///
  /// In en, this message translates to:
  /// **'Easy'**
  String get analysisEasy;

  /// No description provided for @analysisMediumLevel.
  ///
  /// In en, this message translates to:
  /// **'Medium'**
  String get analysisMediumLevel;

  /// No description provided for @analysisHard.
  ///
  /// In en, this message translates to:
  /// **'Hard'**
  String get analysisHard;

  /// No description provided for @analysisStrong.
  ///
  /// In en, this message translates to:
  /// **'Strong'**
  String get analysisStrong;

  /// No description provided for @analysisWeak.
  ///
  /// In en, this message translates to:
  /// **'Weak'**
  String get analysisWeak;

  /// No description provided for @analysisNotAttempted.
  ///
  /// In en, this message translates to:
  /// **'Not attempted'**
  String get analysisNotAttempted;

  /// No description provided for @analysisShowLess.
  ///
  /// In en, this message translates to:
  /// **'Show less'**
  String get analysisShowLess;

  /// No description provided for @analysisNoQuestions.
  ///
  /// In en, this message translates to:
  /// **'No questions here.'**
  String get analysisNoQuestions;

  /// No description provided for @analysisQuestionNumber.
  ///
  /// In en, this message translates to:
  /// **'Question {number}'**
  String analysisQuestionNumber(int number);

  /// No description provided for @analysisSubmittedOn.
  ///
  /// In en, this message translates to:
  /// **'Submitted on {date}'**
  String analysisSubmittedOn(String date);

  /// No description provided for @analysisAutoSubmittedOn.
  ///
  /// In en, this message translates to:
  /// **'Submitted automatically on {date}'**
  String analysisAutoSubmittedOn(String date);

  /// No description provided for @analysisOutOf.
  ///
  /// In en, this message translates to:
  /// **'out of {total} marks'**
  String analysisOutOf(String total);

  /// No description provided for @analysisMarks.
  ///
  /// In en, this message translates to:
  /// **'{score} / {total} marks'**
  String analysisMarks(String score, String total);

  /// No description provided for @analysisPercent.
  ///
  /// In en, this message translates to:
  /// **'{percent}% accuracy'**
  String analysisPercent(int percent);

  /// No description provided for @analysisAccuracyOf.
  ///
  /// In en, this message translates to:
  /// **'{percent}% ({correct} of {answered} answered)'**
  String analysisAccuracyOf(int percent, int correct, int answered);

  /// No description provided for @analysisCounts.
  ///
  /// In en, this message translates to:
  /// **'{correct} correct · {wrong} wrong · {skipped} skipped'**
  String analysisCounts(int correct, int wrong, int skipped);

  /// No description provided for @analysisShowAllTopics.
  ///
  /// In en, this message translates to:
  /// **'Show all {count} topics'**
  String analysisShowAllTopics(int count);

  /// No description provided for @analysisSeconds.
  ///
  /// In en, this message translates to:
  /// **'{s}s'**
  String analysisSeconds(int s);

  /// No description provided for @analysisMinutes.
  ///
  /// In en, this message translates to:
  /// **'{m}m {s}s'**
  String analysisMinutes(int m, int s);

  /// No description provided for @analysisHours.
  ///
  /// In en, this message translates to:
  /// **'{h}h {m}m'**
  String analysisHours(int h, int m);

  /// No description provided for @analysisYourAnswer.
  ///
  /// In en, this message translates to:
  /// **'Your answer'**
  String get analysisYourAnswer;

  /// No description provided for @analysisCorrectAnswer.
  ///
  /// In en, this message translates to:
  /// **'Correct answer'**
  String get analysisCorrectAnswer;

  /// No description provided for @analysisSolution.
  ///
  /// In en, this message translates to:
  /// **'Solution'**
  String get analysisSolution;

  /// No description provided for @practiceOwnTitle.
  ///
  /// In en, this message translates to:
  /// **'Practise on your own'**
  String get practiceOwnTitle;

  /// No description provided for @practiceOwnBody.
  ///
  /// In en, this message translates to:
  /// **'Choose a chapter or a test you have taken. Each answer is checked at once, with its solution.'**
  String get practiceOwnBody;

  /// No description provided for @practiceStart.
  ///
  /// In en, this message translates to:
  /// **'Start practice'**
  String get practiceStart;

  /// No description provided for @practiceStartFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not start the practice. Please try again.'**
  String get practiceStartFailed;

  /// No description provided for @practiceLoadFailed.
  ///
  /// In en, this message translates to:
  /// **'Could not load the chapters. Check your internet and try again.'**
  String get practiceLoadFailed;

  /// No description provided for @practiceNothingYet.
  ///
  /// In en, this message translates to:
  /// **'There is nothing to practise yet. Submit a test and its questions will appear here.'**
  String get practiceNothingYet;

  /// No description provided for @practiceChooseSubject.
  ///
  /// In en, this message translates to:
  /// **'Subject'**
  String get practiceChooseSubject;

  /// No description provided for @practiceChooseChapter.
  ///
  /// In en, this message translates to:
  /// **'Chapter or test'**
  String get practiceChooseChapter;

  /// No description provided for @practiceHowMany.
  ///
  /// In en, this message translates to:
  /// **'Number of questions'**
  String get practiceHowMany;

  /// No description provided for @practiceReview.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get practiceReview;

  /// No description provided for @practiceResume.
  ///
  /// In en, this message translates to:
  /// **'Resume'**
  String get practiceResume;

  /// No description provided for @practiceInProgress.
  ///
  /// In en, this message translates to:
  /// **'In progress'**
  String get practiceInProgress;

  /// No description provided for @practiceClose.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get practiceClose;

  /// No description provided for @practiceSeeSolutions.
  ///
  /// In en, this message translates to:
  /// **'See solutions'**
  String get practiceSeeSolutions;

  /// No description provided for @analysisPractise.
  ///
  /// In en, this message translates to:
  /// **'Practise wrong and skipped questions'**
  String get analysisPractise;

  /// No description provided for @practiceQuestionCount.
  ///
  /// In en, this message translates to:
  /// **'{count} questions'**
  String practiceQuestionCount(int count);

  /// No description provided for @practiceMistakesOnly.
  ///
  /// In en, this message translates to:
  /// **'Only wrong and skipped ({count})'**
  String practiceMistakesOnly(int count);

  /// No description provided for @practiceDoneTitle.
  ///
  /// In en, this message translates to:
  /// **'{correct} of {total} correct'**
  String practiceDoneTitle(int correct, int total);

  /// No description provided for @practiceScore.
  ///
  /// In en, this message translates to:
  /// **'Score: {score} out of {total}'**
  String practiceScore(int score, int total);

  /// No description provided for @practiceCorrectAnswer.
  ///
  /// In en, this message translates to:
  /// **'Correct answer: {answer}'**
  String practiceCorrectAnswer(String answer);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
