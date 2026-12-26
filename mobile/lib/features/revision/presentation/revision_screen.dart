import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/utils/student_class.dart';
import 'package:lms/core/widgets/resource_viewer_screen.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/screens/exam_player_screen.dart';
import 'package:lms/features/exams/presentation/screens/parent_exam_analysis_screen.dart';
import 'package:lms/features/revision/data/revision_chapter.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/features/revision/data/revision_repository.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:lms/routes/app_router.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// Revision section for the student's class or the nursing goal: one tab per
/// subject, in it the units, and one card per chapter with its notes and tests. Normal tests and study
/// material stay in their own screens.
class RevisionScreen extends StatefulWidget {
  const RevisionScreen({super.key, this.repository, this.forNursing = false});

  /// Opened from a bought nursing course: a student with another goal is asked
  /// to switch, because nursing items are given to nursing students only.
  final bool forNursing;

  /// Replaced in tests; the real one is used otherwise.
  final RevisionRepository? repository;

  @override
  State<RevisionScreen> createState() => _RevisionScreenState();
}

class _RevisionScreenState extends State<RevisionScreen> {
  late final _repository = widget.repository ?? RevisionRepository();
  RevisionData? _data;
  bool _failed = false;
  bool _savingClass = false;

  // Units opened or closed by hand, by "subject|unit"; the first starts open.
  final Map<String, bool> _toggled = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    try {
      final data = await _repository.getMyRevision(token);
      if (!mounted) return;
      setState(() {
        _data = data;
        _failed = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _failed = true);
    }
  }

  Future<void> _saveClass(String value) async {
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    setState(() => _savingClass = true);
    try {
      if (value == RevisionData.nursing) {
        await _repository.saveNursingGoal(token);
      } else {
        await _repository.saveClass(
          token,
          value,
          leaveNursing: _data?.isNursing ?? false,
        );
      }
      await _load();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.revisionClassSaveFailed),
        ),
      );
    } finally {
      if (mounted) setState(() => _savingClass = false);
    }
  }

  Future<void> _changeClass() async {
    final value = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      backgroundColor: AppTheme.card(context),
      builder: (sheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          child: SizedBox(
            width: double.infinity,
            child: _classOptions(
              AppLocalizations.of(sheet)!,
              AppLocalizations.of(sheet)!.revisionChangeClass,
              (v) => Navigator.pop(sheet, v),
            ),
          ),
        ),
      ),
    );
    if (value != null && mounted) await _saveClass(value);
  }

  String _className(AppLocalizations l, String key) => switch (key) {
    'CLASS_10' => l.revisionClass10,
    'CLASS_11' => l.revisionClass11,
    'CLASS_12' => l.revisionClass12,
    'DROPPER' => l.revisionDropper,
    RevisionData.nursing => l.revisionNursing,
    _ => key,
  };

  String _subjectName(AppLocalizations l, String key) => switch (key) {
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

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final data = _data;
    final askNursing = widget.forNursing && data != null && !data.isNursing;
    final hasClass = data?.classKey != null && !askNursing;
    final subjects = hasClass ? data!.subjectTabs : const <String>[];
    return DefaultTabController(
      // The controller's length is fixed, so a new class needs a new one.
      key: ValueKey(subjects.join()),
      length: subjects.length,
      child: Scaffold(
        backgroundColor: AppTheme.page(context),
        appBar: AppBar(
          title: Text(l.revisionTitle),
          actions: [
            if (hasClass)
              Padding(
                padding: const EdgeInsets.only(right: 12),
                child: TextButton.icon(
                  onPressed: _savingClass ? null : _changeClass,
                  style: TextButton.styleFrom(
                    foregroundColor: AppTheme.brandInk(context),
                    backgroundColor: AppTheme.brandInk(
                      context,
                    ).withValues(alpha: 0.08),
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                  ),
                  iconAlignment: IconAlignment.end,
                  icon: PhosphorIcon(
                    PhosphorIcons.caretDownBold,
                    size: 12,
                    semanticLabel: l.revisionChangeClass,
                  ),
                  label: Text(_className(l, data!.classKey!)),
                ),
              ),
          ],
          bottom: subjects.isEmpty
              ? null
              : TabBar(
                  isScrollable: true,
                  tabAlignment: TabAlignment.start,
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  dividerColor: AppTheme.line(context),
                  indicatorSize: TabBarIndicatorSize.label,
                  labelColor: AppTheme.brandInk(context),
                  unselectedLabelColor: AppTheme.inkSoft(context),
                  labelStyle: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                  unselectedLabelStyle: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                  tabs: [
                    for (final s in subjects) Tab(text: _subjectName(l, s)),
                  ],
                ),
        ),
        body: _failed && data == null
            ? _Message(
                text: l.revisionLoadFailed,
                onRetry: _load,
                retryLabel: l.revisionRetry,
              )
            : data == null
            ? const Center(child: CircularProgressIndicator())
            : askNursing
            ? _savingClass
                  ? const Center(child: CircularProgressIndicator())
                  : _Message(
                      text: l.revisionOtherGoal,
                      onRetry: () => _saveClass(RevisionData.nursing),
                      retryLabel: l.revisionSwitchToNursing,
                    )
            : !hasClass
            ? _classPicker(context, l, data)
            : subjects.isEmpty
            ? RefreshIndicator(
                onRefresh: _load,
                child: _scrollableMessage(
                  l.revisionNoClassContent(_className(l, data.classKey!)),
                ),
              )
            : TabBarView(
                children: [for (final s in subjects) _subjectPage(l, data, s)],
              ),
      ),
    );
  }

  // Full page, for a student whose class is not set or has no Revision.
  Widget _classPicker(
    BuildContext context,
    AppLocalizations l,
    RevisionData data,
  ) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      _classOptions(
        l,
        data.studentClass.trim().isNotEmpty
            ? l.revisionNoClassContent(data.studentClass)
            : l.revisionNoClass,
        _saveClass,
      ),
    ],
  );

  Widget _classOptions(
    AppLocalizations l,
    String heading,
    ValueChanged<String> onPick,
  ) {
    // A nursing student may also have a class saved; the goal decides.
    final current = (_data?.isNursing ?? false)
        ? RevisionData.nursing
        : toStudentClass(_data?.studentClass ?? '');
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          heading,
          style: TextStyle(
            fontSize: 16,
            height: 1.35,
            color: AppTheme.ink(context),
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final value in [...studentClassValues, RevisionData.nursing])
              ChoiceChip(
                label: Text(
                  value == RevisionData.nursing
                      ? l.revisionNursingGoal
                      : studentClassLabel(l, value),
                ),
                selected: current == value,
                showCheckmark: false,
                selectedColor: AppTheme.primary,
                backgroundColor: AppTheme.card(context),
                side: BorderSide(
                  color: current == value
                      ? AppTheme.primary
                      : AppTheme.line(context),
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 10,
                ),
                labelStyle: TextStyle(
                  fontWeight: FontWeight.w700,
                  color: current == value
                      ? Colors.white
                      : AppTheme.ink(context),
                ),
                onSelected: _savingClass ? null : (_) => onPick(value),
              ),
          ],
        ),
      ],
    );
  }

  Widget _subjectPage(AppLocalizations l, RevisionData data, String subject) {
    final sections = groupByChapter(
      data.examsIn(subject),
      data.materialsIn(subject),
      places: data.places,
    );
    // A subject without units is one plain list, so it needs no headings.
    final plain = sections.length == 1 && sections.first.name.isEmpty;
    final rows = <Widget>[];
    for (final (i, section) in sections.indexed) {
      final id = '$subject|${section.name}';
      final open = plain || (_toggled[id] ?? i == 0);
      if (!plain) {
        rows.add(
          _UnitHeader(
            name: section.name.isEmpty ? l.revisionUnitChapters : section.name,
            count: l.revisionChapterCount(section.chapters.length),
            open: open,
            onTap: () => setState(() => _toggled[id] = !open),
          ),
        );
      }
      if (open) {
        rows.addAll([
          for (final c in section.chapters)
            _ChapterCard(
              chapter: c,
              lockedIds: data.lockedIds,
              onChanged: _load,
            ),
        ]);
      }
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        itemCount: rows.length,
        separatorBuilder: (_, _) => const SizedBox(height: 14),
        itemBuilder: (_, i) => rows[i],
      ),
    );
  }

  // Pull-to-refresh needs a scrollable even when the list is empty.
  Widget _scrollableMessage(String text) => ListView(
    children: [
      const SizedBox(height: 120),
      Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(text, textAlign: TextAlign.center),
        ),
      ),
    ],
  );
}

class _Message extends StatelessWidget {
  const _Message({required this.text, this.onRetry, this.retryLabel});

  final String text;
  final VoidCallback? onRetry;
  final String? retryLabel;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(text, textAlign: TextAlign.center),
          if (onRetry != null) ...[
            const SizedBox(height: 12),
            OutlinedButton(onPressed: onRetry, child: Text(retryLabel ?? '')),
          ],
        ],
      ),
    ),
  );
}

/// Heading of one unit; a tap shows or hides its chapters.
class _UnitHeader extends StatelessWidget {
  const _UnitHeader({
    required this.name,
    required this.count,
    required this.open,
    required this.onTap,
  });

  final String name;
  final String count;
  final bool open;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    expanded: open,
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 52),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 6),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: TextStyle(
                        fontSize: 18,
                        height: 1.25,
                        fontWeight: FontWeight.w800,
                        color: AppTheme.brandInk(context),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      count,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.inkSoft(context),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              PhosphorIcon(
                open ? PhosphorIcons.caretUpBold : PhosphorIcons.caretDownBold,
                size: 18,
                color: AppTheme.inkSoft(context),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _ChapterCard extends StatelessWidget {
  const _ChapterCard({
    required this.chapter,
    required this.lockedIds,
    required this.onChanged,
  });

  final RevisionChapter chapter;
  final Set<String> lockedIds;

  /// Called after a test closes, to show its new status and score.
  final VoidCallback onChanged;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final about = chapter.materials
        .map((m) => (m.description ?? '').trim())
        .firstWhere((d) => d.isNotEmpty, orElse: () => '');
    return Material(
      color: AppTheme.card(context),
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: AppTheme.line(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  chapter.number == null
                      ? chapter.name
                      : l.revisionChapterTitle(chapter.number!, chapter.name),
                  style: TextStyle(
                    fontSize: 18,
                    height: 1.25,
                    fontWeight: FontWeight.w800,
                    color: AppTheme.ink(context),
                  ),
                ),
                if (about.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    about,
                    style: TextStyle(
                      fontSize: 13,
                      height: 1.4,
                      color: AppTheme.inkSoft(context),
                    ),
                  ),
                ],
              ],
            ),
          ),
          for (final m in chapter.materials) ...[
            Divider(height: 1, color: AppTheme.line(context)),
            _materialRow(context, l, m),
          ],
          for (final t in chapter.tests) ...[
            Divider(height: 1, color: AppTheme.line(context)),
            _testRow(context, l, t),
          ],
        ],
      ),
    );
  }

  Widget _iconBox(BuildContext context, IconData icon, Color color) =>
      Container(
        width: 42,
        height: 42,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(12),
        ),
        child: PhosphorIcon(icon, color: color, size: 20),
      );

  TextStyle _rowTitle(BuildContext context) => TextStyle(
    fontSize: 15,
    fontWeight: FontWeight.w700,
    color: AppTheme.ink(context),
  );

  TextStyle _rowMeta(BuildContext context) => TextStyle(
    fontSize: 12.5,
    height: 1.4,
    fontWeight: FontWeight.w500,
    color: AppTheme.inkSoft(context),
  );

  // A locked note needs a plan, so say that and lead to the courses.
  Future<void> _showLocked(BuildContext context, AppLocalizations l) async {
    final go = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(l.revisionLockedTitle),
        content: Text(l.revisionLockedBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: Text(MaterialLocalizations.of(dialog).closeButtonLabel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(l.revisionSeeCourses),
          ),
        ],
      ),
    );
    if (go == true && context.mounted) {
      await Navigator.pushNamed(context, AppRoutes.courses);
      // A course may have been bought there.
      onChanged();
    }
  }

  Widget _materialRow(BuildContext context, AppLocalizations l, Resource m) {
    final isVideo = m.type == 'VIDEO';
    final locked = lockedIds.contains(m.id);
    return InkWell(
      onTap: locked
          ? () => _showLocked(context, l)
          : m.fileUrl.isEmpty
          ? null
          : () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => ResourceViewerScreen(
                  url: m.fileUrl,
                  title: m.title,
                  type: m.type,
                ),
              ),
            ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            _iconBox(
              context,
              isVideo ? PhosphorIcons.playCircleFill : PhosphorIcons.filePdf,
              AppTheme.error,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isVideo ? l.revisionVideo : l.revisionNotes,
                    style: _rowTitle(context),
                  ),
                  // Several files in one chapter need their own names.
                  if (chapter.materials.length > 1)
                    Text(m.title, style: _rowMeta(context)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            PhosphorIcon(
              locked ? PhosphorIcons.lockBold : PhosphorIcons.caretRightBold,
              size: locked ? 18 : 16,
              color: AppTheme.inkSoft(context),
              semanticLabel: locked ? l.revisionLocked : null,
            ),
          ],
        ),
      ),
    );
  }

  Widget _testRow(BuildContext context, AppLocalizations l, ExamModel exam) {
    final now = DateTime.now();
    final status = exam.submissionStatus.toUpperCase();
    final done = status == 'SUBMITTED' || status == 'AUTO_SUBMITTED';
    final inProgress = status == 'IN_PROGRESS';
    final open =
        (exam.startTime == null || !now.isBefore(exam.startTime!)) &&
        (exam.endTime == null || !now.isAfter(exam.endTime!));
    final canPlay = open || inProgress;
    final brand = AppTheme.brandInk(context);

    void play() => Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => ExamPlayerScreen(exam: exam)),
    ).then((_) => onChanged());
    void result() => Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ParentExamAnalysisScreen(examId: exam.id),
      ),
    );

    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
    );
    const size = Size.fromHeight(46);
    // The theme's button styles name no font, so take the app's text style.
    final base = Theme.of(context).textTheme.labelLarge ?? const TextStyle();
    final colour = done
        ? brand
        : canPlay
        ? Colors.white
        : AppTheme.inkSoft(context);
    final label = base.copyWith(
      fontSize: 15,
      fontWeight: FontWeight.w700,
      color: colour,
    );

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              _iconBox(context, PhosphorIcons.clipboardTextBold, brand),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(l.revisionTest, style: _rowTitle(context)),
                    if (chapter.tests.length > 1)
                      Text(exam.title, style: _rowMeta(context)),
                    Text(
                      l.revisionTestMeta(
                        exam.totalQuestions ?? 0,
                        exam.totalMarks.toString(),
                        exam.durationMinutes,
                      ),
                      style: _rowMeta(context),
                    ),
                  ],
                ),
              ),
              if (done && exam.score != null) ...[
                const SizedBox(width: 8),
                Text(
                  l.revisionScore(
                    exam.score.toString(),
                    exam.totalMarks.toString(),
                  ),
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: brand,
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: 12),
          if (done)
            OutlinedButton(
              onPressed: result,
              style: OutlinedButton.styleFrom(
                minimumSize: size,
                shape: shape,
                foregroundColor: brand,
                side: BorderSide(color: brand.withValues(alpha: 0.4)),
              ),
              child: Text(l.revisionViewResult, style: label),
            )
          else
            FilledButton(
              onPressed: canPlay ? play : null,
              style: FilledButton.styleFrom(
                minimumSize: size,
                shape: shape,
                backgroundColor: AppTheme.primary,
                foregroundColor: Colors.white,
              ),
              child: Text(
                inProgress
                    ? l.revisionResume
                    : open
                    ? l.revisionStart
                    : l.revisionNotOpen,
                style: label,
              ),
            ),
        ],
      ),
    );
  }
}
