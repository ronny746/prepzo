import 'package:flutter/material.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/widgets/math_html_renderer.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/widgets/analysis_common.dart';
import 'package:lms/l10n/app_localizations.dart';

/// One question with the student's answer, the right answer and the solution.
class AnalysisQuestionCard extends StatelessWidget {
  const AnalysisQuestionCard({
    super.key,
    required this.number,
    required this.question,
  });
  final int number;
  final ExamAnalysisDetailModel question;

  static String _escape(String v) => v
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');

  static String _img(String url) =>
      '<img src="${QuestionImage.resolve(url).replaceAll('"', '&quot;')}" />';

  bool _isSelected(ExamAnalysisOptionModel option) {
    final ua = question.userAnswer;
    if (ua == null || option.id.isEmpty) return false;
    return ua.selectedOptionId == option.id ||
        ua.selectedOptionIds.contains(option.id);
  }

  /// Question, options and solution in ONE html page (one WebView per card
  /// instead of one per option), so maths-heavy reviews stay light.
  String _cardHtml() {
    final b = StringBuffer('<div>${question.questionText}</div>');
    final img = question.questionImageUrl;
    if (img != null && !question.questionText.contains(img)) b.write(_img(img));

    if (question.isTypedAnswer) {
      final typed = question.userAnswer?.typedAnswer;
      final correctText = question.correctAnswerText.trim();
      final answered = (typed ?? '').isNotEmpty;
      final ok = question.isCorrect;
      final border = !answered ? '#CBD5E1' : (ok ? '#10B981' : '#EF4444');
      final bg = !answered ? '#F8FAFC' : (ok ? '#ECFDF5' : '#FEF2F2');
      b.write(
        '<div style="margin-top:10px;border:1.5px solid $border;background:$bg;'
        'border-radius:12px;padding:8px 12px;color:#0F172A">'
        '<div style="font-size:11px;font-weight:700;color:#64748B">YOUR ANSWER</div>'
        '<div style="font-weight:700">${answered ? _escape(typed!) : 'Not answered'}</div></div>',
      );
      if (correctText.isNotEmpty) {
        b.write(
          '<div style="margin-top:8px;border:1.5px solid #10B981;background:#ECFDF5;'
          'border-radius:12px;padding:8px 12px;color:#0F172A">'
          '<div style="font-size:11px;font-weight:700;color:#059669">CORRECT ANSWER</div>'
          '<div style="font-weight:700">$correctText</div></div>',
        );
      }
    } else if (question.options.isNotEmpty) {
      b.write('<div style="margin-top:10px">');
      for (final option in question.options) {
        final selected = _isSelected(option);
        final border = option.isCorrect
            ? '#10B981'
            : selected
            ? '#EF4444'
            : '#E2E8F0';
        final bg = option.isCorrect
            ? '#ECFDF5'
            : selected
            ? '#FEF2F2'
            : '#FAFAFA';
        final mark = option.isCorrect
            ? '<span style="color:#059669;font-weight:800">&#10003;&nbsp;</span>'
            : selected
            ? '<span style="color:#DC2626;font-weight:800">&#10007;&nbsp;</span>'
            : '';
        final tag = selected
            ? '<span style="font-size:10px;font-weight:700;color:#64748B">&nbsp;(your answer)</span>'
            : '';
        final optImg =
            option.imageUrl != null && !option.text.contains(option.imageUrl!)
            ? _img(option.imageUrl!)
            : '';
        b.write(
          '<div style="border:${option.isCorrect || selected ? 1.5 : 1}px solid $border;'
          'background:$bg;color:#0F172A;border-radius:12px;padding:8px 12px;margin:8px 0">'
          '$mark${option.text}$tag$optImg</div>',
        );
      }
      b.write('</div>');
    }
    if (question.explanation.isNotEmpty) {
      b.write(
        '<div style="margin-top:12px;padding:12px;border-radius:14px;'
        'background:rgba(201,148,32,0.06);border:1px solid rgba(201,148,32,0.2)">'
        '<div style="font-size:10px;font-weight:900;letter-spacing:0.5px;'
        'color:#B7791F;margin-bottom:4px">EXPLANATION</div>'
        '<div style="font-size:13px">${question.explanation}</div></div>',
      );
    }
    return b.toString();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final (String status, Color color) = !question.wasAnswered
        ? (l.analysisSkipped, AppTheme.inkSoft(context))
        : question.isCorrect
        ? (l.analysisCorrect, AnalysisColors.correct)
        : !question.gradable
        ? (l.analysisNotMarked, AppTheme.inkSoft(context))
        : (l.analysisWrong, AnalysisColors.wrong);
    final marks = question.marksObtained;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Wrap, not Row: on a narrow phone the time moves to the next line
          // instead of overflowing.
          Wrap(
            spacing: 10,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(
                l.analysisQuestionNumber(number),
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 15,
                  color: AppTheme.ink(context),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '$status (${marks > 0 ? '+' : ''}$marks)',
                  style: TextStyle(
                    color: color,
                    fontWeight: FontWeight.w700,
                    fontSize: 12.5,
                  ),
                ),
              ),
              if (question.timeSeconds > 0)
                Text(
                  formatAnalysisTime(l, question.timeSeconds),
                  style: TextStyle(
                    fontSize: 12.5,
                    color: AppTheme.inkSoft(context),
                    fontWeight: FontWeight.w600,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 12),
          MathHtmlRenderer(
            htmlContent: _cardHtml(),
            baseFontSize: 15,
            fontColor: AppTheme.ink(context),
          ),
        ],
      ),
    );
  }
}
