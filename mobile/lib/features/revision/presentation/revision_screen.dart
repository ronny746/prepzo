import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/utils/split_title.dart';
import 'package:lms/core/utils/student_class.dart';
import 'package:lms/core/widgets/resource_viewer_screen.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/screens/exam_player_screen.dart';
import 'package:lms/features/exams/presentation/screens/parent_exam_analysis_screen.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/features/revision/data/revision_repository.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// Revision section: revision tests and materials for the student's class,
/// one tab per subject, each with Tests and Materials. Normal tests and study material stay in their own screens.
class RevisionScreen extends StatefulWidget {
  const RevisionScreen({super.key, this.repository});

  /// Replaced in tests; the real one is used otherwise.
  final RevisionRepository? repository;

  @override
  State<RevisionScreen> createState() => _RevisionScreenState();
}

class _RevisionScreenState extends State<RevisionScreen> {
  late final _repository = widget.repository ?? RevisionRepository();
  RevisionData? _data;
  bool _failed = false;
  bool _showMaterials = false;
  bool _pickingClass = false;
  bool _savingClass = false;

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
      await _repository.saveClass(token, value);
      await _load();
      if (mounted) setState(() => _pickingClass = false);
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

  String _className(AppLocalizations l, String key) => switch (key) {
    'CLASS_10' => l.revisionClass10,
    'CLASS_11' => l.revisionClass11,
    'CLASS_12' => l.revisionClass12,
    'DROPPER' => l.revisionDropper,
    _ => key,
  };

  String _subjectName(AppLocalizations l, String key) => switch (key) {
    'MATHS' => l.revisionSubjectMaths,
    'SCIENCE' => l.revisionSubjectScience,
    'PHYSICS' => l.revisionSubjectPhysics,
    'CHEMISTRY' => l.revisionSubjectChemistry,
    'BIOLOGY' => l.revisionSubjectBiology,
    _ => l.revisionSubjectOther,
  };

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final data = _data;
    final hasClass = data?.classKey != null;
    final subjects = hasClass && !_pickingClass
        ? data!.subjectTabs
        : const <String>[];
    return DefaultTabController(
      // The controller's length is fixed, so a new class needs a new one.
      key: ValueKey(subjects.join()),
      length: subjects.length,
      child: Scaffold(
        backgroundColor: AppTheme.page(context),
        appBar: AppBar(
          title: Text(l.revisionTitle),
          actions: [
            if (hasClass && !_pickingClass)
              TextButton(
                onPressed: () => setState(() => _pickingClass = true),
                child: Text(l.revisionChangeClass),
              ),
          ],
          bottom: subjects.isEmpty
              ? null
              : TabBar(
                  isScrollable: subjects.length > 3,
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
            : !hasClass || _pickingClass
            ? _classPicker(context, l, data)
            : subjects.isEmpty
            ? RefreshIndicator(
                onRefresh: _load,
                child: _scrollableMessage(
                  l.revisionNoClassContent(_className(l, data.classKey!)),
                ),
              )
            : TabBarView(
                children: [
                  for (final s in subjects) _subjectPage(context, l, data, s),
                ],
              ),
      ),
    );
  }

  Widget _classPicker(
    BuildContext context,
    AppLocalizations l,
    RevisionData data,
  ) {
    final current = toStudentClass(data.studentClass);
    final unsupported =
        data.classKey == null && data.studentClass.trim().isNotEmpty;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          unsupported
              ? l.revisionNoClassContent(data.studentClass)
              : l.revisionNoClass,
          style: TextStyle(
            color: AppTheme.inkSoft(context),
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final value in studentClassValues)
              ChoiceChip(
                label: Text(studentClassLabel(l, value)),
                selected: current == value,
                onSelected: _savingClass ? null : (_) => _saveClass(value),
              ),
          ],
        ),
      ],
    );
  }

  Widget _subjectPage(
    BuildContext context,
    AppLocalizations l,
    RevisionData data,
    String subject,
  ) {
    final exams = data.examsIn(subject);
    final materials = data.materialsIn(subject);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
          child: Text(
            l.revisionSubtitle(_className(l, data.classKey!)),
            style: TextStyle(
              color: AppTheme.inkSoft(context),
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: SegmentedButton<bool>(
            showSelectedIcon: false,
            segments: [
              ButtonSegment(
                value: false,
                label: Text('${l.revisionTabTests} (${exams.length})'),
              ),
              ButtonSegment(
                value: true,
                label: Text('${l.revisionTabMaterials} (${materials.length})'),
              ),
            ],
            selected: {_showMaterials},
            onSelectionChanged: (v) => setState(() => _showMaterials = v.first),
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: _showMaterials
                ? _materials(context, l, materials)
                : _tests(context, l, exams),
          ),
        ),
      ],
    );
  }

  Widget _tests(
    BuildContext context,
    AppLocalizations l,
    List<ExamModel> exams,
  ) {
    if (exams.isEmpty) return _scrollableMessage(l.revisionNoTests);
    final now = DateTime.now();
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: exams.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, i) {
        final exam = exams[i];
        final status = exam.submissionStatus.toUpperCase();
        final done = status == 'SUBMITTED' || status == 'AUTO_SUBMITTED';
        final inProgress = status == 'IN_PROGRESS';
        final notYet = exam.startTime != null && now.isBefore(exam.startTime!);
        final ended = exam.endTime != null && now.isAfter(exam.endTime!);
        final open = !notYet && !ended;
        return Card(
          elevation: 0,
          color: AppTheme.card(context),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: BorderSide(color: AppTheme.soft(context)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _title(context, exam.title),
                const SizedBox(height: 4),
                Text(
                  l.revisionTestMeta(
                    exam.totalQuestions ?? 0,
                    exam.totalMarks.toString(),
                    exam.durationMinutes,
                  ),
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (done && exam.score != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    l.revisionScore(
                      exam.score.toString(),
                      exam.totalMarks.toString(),
                    ),
                    style: TextStyle(
                      color: AppTheme.primary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerRight,
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primary,
                      foregroundColor: Colors.white,
                      elevation: 0,
                    ),
                    onPressed: done
                        ? () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) =>
                                  ParentExamAnalysisScreen(examId: exam.id),
                            ),
                          )
                        : (open || inProgress)
                        ? () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => ExamPlayerScreen(exam: exam),
                            ),
                          ).then((_) => _load())
                        : null,
                    icon: PhosphorIcon(
                      done
                          ? PhosphorIcons.chartLineUpBold
                          : PhosphorIcons.playBold,
                      size: 14,
                    ),
                    label: Text(
                      done
                          ? l.revisionViewResult
                          : inProgress
                          ? l.revisionResume
                          : open
                          ? l.revisionStart
                          : l.revisionNotOpen,
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _materials(
    BuildContext context,
    AppLocalizations l,
    List<Resource> materials,
  ) {
    if (materials.isEmpty) {
      return _scrollableMessage(l.revisionNoMaterials);
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: materials.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, i) {
        final m = materials[i];
        final isVideo = m.type == 'VIDEO';
        return Material(
          color: AppTheme.card(context),
          borderRadius: BorderRadius.circular(16),
          child: ListTile(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: BorderSide(color: AppTheme.soft(context)),
            ),
            leading: PhosphorIcon(
              isVideo ? PhosphorIcons.playCircleFill : PhosphorIcons.filePdf,
              color: isVideo ? AppTheme.primary : AppTheme.error,
            ),
            title: _title(context, m.title),
            subtitle: (m.description ?? '').isEmpty
                ? null
                : Text(
                    m.description!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
            trailing: const PhosphorIcon(
              PhosphorIcons.caretRight,
              size: 16,
              color: Colors.grey,
            ),
            onTap: m.fileUrl.isEmpty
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
          ),
        );
      },
    );
  }

  // The class and chapter number small on top, the chapter name below it.
  Widget _title(BuildContext context, String title) {
    final (:name, :series) = splitTitle(title);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (series != null) ...[
          Text(
            series,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: AppTheme.inkSoft(context),
            ),
          ),
          const SizedBox(height: 2),
        ],
        Text(
          name,
          style: TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 16,
            color: AppTheme.ink(context),
          ),
        ),
      ],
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
