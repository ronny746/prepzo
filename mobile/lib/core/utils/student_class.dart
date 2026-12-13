import 'package:lms/l10n/app_localizations.dart';

/// Classes a student can pick. These exact values are saved on the profile
/// (`metadata.studentClass`), the same ones the website uses.
const List<String> studentClassValues = [
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Dropper',
];

/// Display name of one of [studentClassValues].
String studentClassLabel(AppLocalizations l, String value) => switch (value) {
  'Class 9' => l.studentClass9,
  'Class 10' => l.revisionClass10,
  'Class 11' => l.revisionClass11,
  'Class 12' => l.revisionClass12,
  'Dropper' => l.studentClassDropper,
  _ => value,
};

/// Maps older free-text classes ("11th", "dropper") to one of
/// [studentClassValues], or null. Same order of checks as the server's
/// classKeyFor: "12th pass" is a dropper.
String? toStudentClass(String? value) {
  final s = (value ?? '').toLowerCase();
  if (s.trim().isEmpty) return null;
  if (RegExp(r'drop|repeat|13|pass').hasMatch(s)) return 'Dropper';
  if (RegExp(r'12|xii').hasMatch(s)) return 'Class 12';
  if (RegExp(r'11|xi').hasMatch(s)) return 'Class 11';
  if (RegExp(r'10|\bx(th)?\b').hasMatch(s)) return 'Class 10';
  if (RegExp(r'9|\bix(th)?\b').hasMatch(s)) return 'Class 9';
  return null;
}
