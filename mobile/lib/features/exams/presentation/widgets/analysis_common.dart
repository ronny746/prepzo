import 'package:flutter/material.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/l10n/app_localizations.dart';

/// Colours with one meaning each across the analysis page.
abstract final class AnalysisColors {
  static const correct = Color(0xFF059669);
  static const wrong = Color(0xFFDC2626);
  static const medium = Color(0xFFB45309);
}

/// "6m 14s", or "14s" under a minute, or "1h 5m" from an hour.
String formatAnalysisTime(AppLocalizations l, int seconds) {
  if (seconds < 60) return l.analysisSeconds(seconds);
  if (seconds < 3600) return l.analysisMinutes(seconds ~/ 60, seconds % 60);
  return l.analysisHours(seconds ~/ 3600, seconds % 3600 ~/ 60);
}

/// Correct, wrong and skipped questions as parts of one bar.
class AnalysisBar extends StatelessWidget {
  const AnalysisBar({super.key, required this.stats, this.height = 8});

  final ExamAnalysisStatsModel stats;
  final double height;

  @override
  Widget build(BuildContext context) {
    Widget part(int flex, Color color) => Expanded(
      flex: flex,
      child: ColoredBox(color: color),
    );
    return ClipRRect(
      borderRadius: BorderRadius.circular(height),
      child: ColoredBox(
        color: AppTheme.line(context),
        child: SizedBox(
          height: height,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (stats.correct > 0)
                part(stats.correct, AnalysisColors.correct),
              if (stats.wrong > 0) part(stats.wrong, AnalysisColors.wrong),
              if (stats.totalQuestions - stats.correct - stats.wrong > 0)
                part(
                  stats.totalQuestions - stats.correct - stats.wrong,
                  Colors.transparent,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
