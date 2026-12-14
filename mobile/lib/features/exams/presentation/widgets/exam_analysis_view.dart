import 'package:flutter/material.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/utils/split_title.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/widgets/analysis_common.dart';
import 'package:lms/features/exams/presentation/widgets/analysis_question_card.dart';
import 'package:lms/features/exams/presentation/widgets/start_practice.dart';
import 'package:lms/l10n/app_localizations.dart';

enum _Filter { all, correct, wrong, skipped }

/// How well a topic is known, worst first.
enum TopicLevel { weak, medium, strong, notAttempted }

/// Same limits as the server: 70% and above strong, 50% and above medium.
TopicLevel topicLevelOf(ExamAnalysisStatsModel stats) {
  final accuracy = stats.answeredAccuracy;
  if (accuracy == null) return TopicLevel.notAttempted;
  if (accuracy >= 70) return TopicLevel.strong;
  return accuracy >= 50 ? TopicLevel.medium : TopicLevel.weak;
}

/// The result page, top to bottom: score, subjects, topics, difficulty and
/// every question with its solution. Nothing is folded away.
class ExamAnalysisView extends StatefulWidget {
  const ExamAnalysisView({
    super.key,
    required this.analysis,
    this.practiceExamId,
  });

  final ParentExamAnalysisModel analysis;

  /// Set for the student's own result: offers practice of the questions not
  /// answered correctly. Null for a parent.
  final String? practiceExamId;

  static const practiceCount = 20;

  @override
  State<ExamAnalysisView> createState() => _ExamAnalysisViewState();
}

class _ExamAnalysisViewState extends State<ExamAnalysisView> {
  static const _topicsShown = 5;

  _Filter _filter = _Filter.all;
  late String _subject;
  bool _allTopics = false;

  @override
  void initState() {
    super.initState();
    final subjects = widget.analysis.subjectStats.keys;
    _subject = subjects.isEmpty ? '' : subjects.first;
  }

  static bool _matches(_Filter filter, ExamAnalysisDetailModel q) =>
      switch (filter) {
        _Filter.all => true,
        _Filter.correct => q.wasAnswered && q.isCorrect,
        _Filter.wrong => q.wasAnswered && !q.isCorrect && q.gradable,
        _Filter.skipped => !q.wasAnswered,
      };

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final a = widget.analysis;
    final subjects = a.subjectStats.keys.toList();
    final notCorrect = a.details.where((q) => !q.isCorrect).length;
    final inSubject = subjects.length > 1
        ? a.details.where((q) => q.subjectName == _subject).toList()
        : a.details;
    // Keep each question's own number when the list is filtered.
    final shown = [
      for (final (i, q) in inSubject.indexed)
        if (_matches(_filter, q)) (number: i + 1, question: q),
    ];

    // A lazy list: only the question cards on screen are built, each with one
    // small WebView, so maths-heavy solutions do not freeze the app.
    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
          sliver: SliverList.list(
            children: [
              _ScoreCard(analysis: a),
              if (widget.practiceExamId != null && notCorrect > 0) ...[
                const SizedBox(height: 12),
                PracticeButton(
                  label: l.analysisPractise,
                  onStart: () => startSelfPractice(
                    context,
                    examId: widget.practiceExamId!,
                    numberOfQuestions: ExamAnalysisView.practiceCount,
                    mistakesOnly: true,
                  ),
                ),
              ],
              if (subjects.length > 1) ...[
                _heading(l.analysisSubjects),
                _group([
                  for (final e in a.subjectStats.entries)
                    _StatRow(
                      name: e.key,
                      stats: e.value,
                      trailing: l.analysisMarks(
                        e.value.score.toString(),
                        e.value.totalMarks.toString(),
                      ),
                    ),
                ]),
              ],
              ..._topics(l, a),
              ..._difficulty(l, a),
              if (a.details.isNotEmpty) ...[
                _heading(l.analysisQuestions),
                if (subjects.length > 1) ...[
                  _chips([
                    for (final s in subjects)
                      _chip(
                        s,
                        _subject == s,
                        () => setState(() => _subject = s),
                      ),
                  ]),
                  const SizedBox(height: 8),
                ],
                _chips([
                  for (final f in _Filter.values)
                    _chip(
                      '${_filterName(l, f)} (${inSubject.where((q) => _matches(f, q)).length})',
                      _filter == f,
                      () => setState(() => _filter = f),
                    ),
                ]),
              ],
            ],
          ),
        ),
        if (a.details.isNotEmpty && shown.isEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Text(
                l.analysisNoQuestions,
                textAlign: TextAlign.center,
                style: TextStyle(color: AppTheme.inkSoft(context)),
              ),
            ),
          ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          sliver: SliverList.separated(
            itemCount: shown.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, i) => AnalysisQuestionCard(
              key: ValueKey(shown[i].question.questionId),
              number: shown[i].number,
              question: shown[i].question,
            ),
          ),
        ),
      ],
    );
  }

  List<Widget> _topics(AppLocalizations l, ParentExamAnalysisModel a) {
    if (a.topicStats.isEmpty) return const [];
    // Topics to work on first, untouched ones last.
    final topics = a.topicStats.entries.toList()
      ..sort((x, y) {
        final level = topicLevelOf(
          x.value,
        ).index.compareTo(topicLevelOf(y.value).index);
        if (level != 0) return level;
        return (x.value.answeredAccuracy ?? 0).compareTo(
          y.value.answeredAccuracy ?? 0,
        );
      });
    final visible = _allTopics ? topics : topics.take(_topicsShown).toList();
    return [
      _heading(l.analysisTopics),
      _group([
        for (final e in visible)
          _StatRow(name: e.key, stats: e.value, level: topicLevelOf(e.value)),
        if (topics.length > _topicsShown)
          TextButton(
            onPressed: () => setState(() => _allTopics = !_allTopics),
            style: TextButton.styleFrom(
              minimumSize: const Size.fromHeight(48),
              foregroundColor: AppTheme.brandInk(context),
            ),
            child: Text(
              _allTopics
                  ? l.analysisShowLess
                  : l.analysisShowAllTopics(topics.length),
            ),
          ),
      ]),
    ];
  }

  List<Widget> _difficulty(AppLocalizations l, ParentExamAnalysisModel a) {
    final names = {
      'Easy': l.analysisEasy,
      'Medium': l.analysisMediumLevel,
      'Hard': l.analysisHard,
    };
    final rows = [
      for (final e in names.entries)
        if ((a.difficultyStats[e.key]?.totalQuestions ?? 0) > 0)
          _StatRow(
            name: e.value,
            stats: a.difficultyStats[e.key]!,
            trailing: _accuracyText(l, a.difficultyStats[e.key]!),
          ),
    ];
    if (rows.isEmpty) return const [];
    return [_heading(l.analysisDifficulty), _group(rows)];
  }

  static String _accuracyText(AppLocalizations l, ExamAnalysisStatsModel s) =>
      s.answeredAccuracy == null
      ? l.analysisNotAttempted
      : l.analysisPercent(s.answeredAccuracy!);

  static String _filterName(AppLocalizations l, _Filter f) => switch (f) {
    _Filter.all => l.analysisAll,
    _Filter.correct => l.analysisCorrect,
    _Filter.wrong => l.analysisWrong,
    _Filter.skipped => l.analysisSkipped,
  };

  Widget _heading(String text) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 24, 4, 10),
    child: Text(
      text,
      style: TextStyle(
        fontSize: 17,
        fontWeight: FontWeight.w800,
        color: AppTheme.ink(context),
      ),
    ),
  );

  Widget _group(List<Widget> rows) => Material(
    color: AppTheme.card(context),
    clipBehavior: Clip.antiAlias,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(16),
      side: BorderSide(color: AppTheme.line(context)),
    ),
    child: Column(
      children: [
        for (final (i, row) in rows.indexed) ...[
          if (i > 0) Divider(height: 1, color: AppTheme.line(context)),
          row,
        ],
      ],
    ),
  );

  Widget _chips(List<Widget> chips) => SingleChildScrollView(
    scrollDirection: Axis.horizontal,
    child: Row(spacing: 8, children: chips),
  );

  Widget _chip(String label, bool selected, VoidCallback onTap) => ChoiceChip(
    label: Text(label),
    selected: selected,
    showCheckmark: false,
    selectedColor: AppTheme.primary,
    backgroundColor: AppTheme.card(context),
    side: BorderSide(
      color: selected ? AppTheme.primary : AppTheme.line(context),
    ),
    labelStyle: TextStyle(
      fontSize: 13,
      fontWeight: FontWeight.w700,
      color: selected ? Colors.white : AppTheme.ink(context),
    ),
    onSelected: (_) => onTap(),
  );
}

class _ScoreCard extends StatelessWidget {
  const _ScoreCard({required this.analysis});

  final ParentExamAnalysisModel analysis;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final all = analysis.subjectStats.values;
    int sum(int Function(ExamAnalysisStatsModel) f) =>
        all.fold(0, (t, s) => t + f(s));
    final totalMarks = analysis.totalMarks > 0
        ? analysis.totalMarks
        : analysis.details.fold<num>(0, (t, q) => t + q.marks);
    final stats = ExamAnalysisStatsModel(
      totalQuestions: sum((s) => s.totalQuestions),
      attempted: sum((s) => s.attempted),
      correct: sum((s) => s.correct),
      wrong: sum((s) => s.wrong),
      totalMarks: totalMarks,
      score: analysis.score,
      accuracy: 0,
    );
    final (:name, :series) = splitTitle(analysis.examTitle);
    final soft = TextStyle(
      fontSize: 13,
      height: 1.4,
      fontWeight: FontWeight.w500,
      color: AppTheme.inkSoft(context),
    );
    final when = analysis.submittedAt?.toLocal();
    final auto = analysis.submissionStatus == 'AUTO_SUBMITTED';
    final date = when == null
        ? null
        : MaterialLocalizations.of(context).formatMediumDate(when);

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (name.isNotEmpty)
            Text(
              name,
              style: TextStyle(
                fontSize: 18,
                height: 1.25,
                fontWeight: FontWeight.w800,
                color: AppTheme.ink(context),
              ),
            ),
          if (series != null) Text(series, style: soft),
          if (date != null)
            Text(
              auto
                  ? l.analysisAutoSubmittedOn(date)
                  : l.analysisSubmittedOn(date),
              style: soft,
            ),
          const SizedBox(height: 14),
          Text.rich(
            TextSpan(
              text: '${analysis.score}',
              style: TextStyle(
                fontSize: 40,
                height: 1.1,
                fontWeight: FontWeight.w800,
                color: AppTheme.brandInk(context),
              ),
              children: [
                TextSpan(
                  text: ' ${l.analysisOutOf(totalMarks.toString())}',
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.inkSoft(context),
                  ),
                ),
              ],
            ),
          ),
          if (stats.totalQuestions > 0) ...[
            const SizedBox(height: 14),
            AnalysisBar(stats: stats, height: 12),
            const SizedBox(height: 12),
            Row(
              children: [
                _count(
                  context,
                  AnalysisColors.correct,
                  stats.correct,
                  l.analysisCorrect,
                ),
                _count(
                  context,
                  AnalysisColors.wrong,
                  stats.wrong,
                  l.analysisWrong,
                ),
                _count(
                  context,
                  AppTheme.line(context),
                  stats.skipped,
                  l.analysisSkipped,
                ),
              ],
            ),
            const SizedBox(height: 14),
            Divider(height: 1, color: AppTheme.line(context)),
            const SizedBox(height: 12),
            _fact(
              context,
              l.analysisAccuracy,
              stats.answeredAccuracy == null
                  ? l.analysisNotAttempted
                  : l.analysisAccuracyOf(
                      stats.answeredAccuracy!,
                      stats.correct,
                      stats.correct + stats.wrong,
                    ),
            ),
            if (analysis.secondsOnQuestions > 0) ...[
              const SizedBox(height: 8),
              _fact(
                context,
                l.analysisTime,
                formatAnalysisTime(l, analysis.secondsOnQuestions),
              ),
            ],
          ],
        ],
      ),
    );
  }

  Widget _count(BuildContext context, Color color, int value, String label) =>
      Expanded(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 10,
              height: 10,
              margin: const EdgeInsets.only(top: 6, right: 8),
              decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            ),
            Flexible(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '$value',
                    style: TextStyle(
                      fontSize: 18,
                      height: 1.2,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.ink(context),
                    ),
                  ),
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 12.5,
                      color: AppTheme.inkSoft(context),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );

  Widget _fact(BuildContext context, String label, String value) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Expanded(
        flex: 2,
        child: Text(
          label,
          style: TextStyle(fontSize: 14, color: AppTheme.inkSoft(context)),
        ),
      ),
      const SizedBox(width: 12),
      Expanded(
        flex: 3,
        child: Text(
          value,
          textAlign: TextAlign.end,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w700,
            color: AppTheme.ink(context),
          ),
        ),
      ),
    ],
  );
}

/// A subject, topic or difficulty: name, result, bar and the three counts.
class _StatRow extends StatelessWidget {
  const _StatRow({
    required this.name,
    required this.stats,
    this.trailing,
    this.level,
  });

  final String name;
  final ExamAnalysisStatsModel stats;
  final String? trailing;
  final TopicLevel? level;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final (String text, Color color) = switch (level) {
      TopicLevel.weak => (l.analysisWeak, AnalysisColors.wrong),
      TopicLevel.medium => (l.analysisMediumLevel, AnalysisColors.medium),
      TopicLevel.strong => (l.analysisStrong, AnalysisColors.correct),
      TopicLevel.notAttempted => (
        l.analysisNotAttempted,
        AppTheme.inkSoft(context),
      ),
      null => (trailing ?? '', AppTheme.ink(context)),
    };
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  name,
                  style: TextStyle(
                    fontSize: 15,
                    height: 1.3,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.ink(context),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Text(
                text,
                style: TextStyle(
                  fontSize: 14,
                  height: 1.4,
                  fontWeight: FontWeight.w700,
                  color: color,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          AnalysisBar(stats: stats),
          const SizedBox(height: 6),
          Text(
            l.analysisCounts(stats.correct, stats.wrong, stats.skipped),
            style: TextStyle(
              fontSize: 12.5,
              color: AppTheme.inkSoft(context),
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}
