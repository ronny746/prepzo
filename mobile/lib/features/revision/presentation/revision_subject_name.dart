import 'package:lms/l10n/app_localizations.dart';

/// Shown name of a revision subject key (see `RevisionData.subjectOrder`).
String revisionSubjectName(AppLocalizations l, String key) => switch (key) {
  'MATHS' => l.revisionSubjectMaths,
  'SCIENCE' => l.revisionSubjectScience,
  'PHYSICS' => l.revisionSubjectPhysics,
  'CHEMISTRY' => l.revisionSubjectChemistry,
  'BIOLOGY' => l.revisionSubjectBiology,
  'NURSING_FUNDAMENTALS' => l.revisionSubjectNursingFundamentals,
  'MEDICAL_SURGICAL' => l.revisionSubjectMedicalSurgical,
  'CHILD_HEALTH' => l.revisionSubjectChildHealth,
  'COMMUNITY_HEALTH' => l.revisionSubjectCommunityHealth,
  'OBSTETRICS_GYNAECOLOGY' => l.revisionSubjectObstetrics,
  'PHARMACOLOGY' => l.revisionSubjectPharmacology,
  'MENTAL_HEALTH' => l.revisionSubjectMentalHealth,
  'ANATOMY_PHYSIOLOGY' => l.revisionSubjectAnatomy,
  'NURSING_RESEARCH' => l.revisionSubjectNursingResearch,
  'NURSING_MANAGEMENT' => l.revisionSubjectNursingManagement,
  'EMERGENCY_NURSING' => l.revisionSubjectEmergencyNursing,
  'NUTRITION' => l.revisionSubjectNutrition,
  'MICROBIOLOGY' => l.revisionSubjectMicrobiology,
  'GENERAL_KNOWLEDGE' => l.revisionSubjectGeneralKnowledge,
  _ => l.revisionSubjectOther,
};
