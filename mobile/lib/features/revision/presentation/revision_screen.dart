import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/widgets/resource_viewer_screen.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/presentation/screens/exam_player_screen.dart';
import 'package:lms/features/exams/presentation/screens/parent_exam_analysis_screen.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/features/revision/data/revision_repository.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// Revision section: revision tests and materials for the student's class,
/// in two tabs. Normal tests and study material stay in their own screens.
class RevisionScreen extends StatefulWidget {
  const RevisionScreen({super.key});

  @override
  State<RevisionScreen> createState() => _RevisionScreenState();
}

class _RevisionScreenState extends State<RevisionScreen> {
  RevisionData? _data;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    try {
      final data = await RevisionRepository().getMyRevision(token);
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

  String _className(AppLocalizations l, String key) => switch (key) {
    'CLASS_11' => l.revisionClass11,
    'CLASS_12' => l.revisionClass12,
    'DROPPER' => l.revisionDropper,
    _ => key,
  };

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final data = _data;
    // Free revision tests reach every student, so tabs show even without a class.
    final showTabs =
        data != null && (data.classKey != null || data.exams.isNotEmpty);
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        backgroundColor: AppTheme.page(context),
        appBar: AppBar(
          title: Text(l.revisionTitle),
          bottom: !showTabs
              ? null
              : TabBar(
                  tabs: [
                    Tab(text: '${l.revisionTabTests} (${data.exams.length})'),
                    Tab(
                      text:
                          '${l.revisionTabMaterials} (${data.materials.length})',
                    ),
                  ],
                ),
        ),
        body: _failed
            ? _Message(
                text: l.revisionLoadFailed,
                onRetry: _load,
                retryLabel: l.revisionRetry,
              )
            : data == null
            ? const Center(child: CircularProgressIndicator())
            : !showTabs
            ? _Message(text: l.revisionNoClass)
            : Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                    child: Text(
                      data.classKey == null
                          ? l.revisionNoClass
                          : l.revisionSubtitle(_className(l, data.classKey!)),
                      style: TextStyle(
                        color: AppTheme.inkSoft(context),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  Expanded(
                    child: TabBarView(
                      children: [
                        RefreshIndicator(
                          onRefresh: _load,
                          child: _tests(context, l, data.exams),
                        ),
                        RefreshIndicator(
                          onRefresh: _load,
                          child: _materials(context, l, data),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
      ),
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
                Text(
                  exam.title,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 15,
                    color: AppTheme.ink(context),
                  ),
                ),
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
    RevisionData data,
  ) {
    if (data.materials.isEmpty) {
      return _scrollableMessage(l.revisionNoMaterials);
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: data.materials.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, i) {
        final m = data.materials[i];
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
            title: Text(
              m.title,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                color: AppTheme.ink(context),
              ),
            ),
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
