import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/network/api_exception.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/utils/split_title.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/data/models/exams_models.dart';
import 'package:lms/features/exams/data/models/practice_source.dart';
import 'package:lms/features/exams/data/repositories/exams_repository.dart';
import 'package:lms/features/exams/presentation/screens/dpp_practice_player_screen.dart';
import 'package:lms/features/revision/presentation/revision_subject_name.dart';
import 'package:lms/l10n/app_localizations.dart';

/// Creates a practice session and opens it; completes when the student is back.
Future<void> startSelfPractice(
  BuildContext context, {
  required String examId,
  required int numberOfQuestions,
  bool mistakesOnly = false,
}) async {
  final l = AppLocalizations.of(context)!;
  final navigator = Navigator.of(context);
  final messenger = ScaffoldMessenger.of(context);
  try {
    final session = await context.read<ExamsRepository>().startSelfPractice(
      context.read<AuthBloc>().state.session?.accessToken ?? '',
      examId: examId,
      numberOfQuestions: numberOfQuestions,
      mistakesOnly: mistakesOnly,
    );
    await navigator.push(
      MaterialPageRoute<void>(
        builder: (_) => DppPracticePlayerScreen(
          exam: practiceSessionExam(id: session.id, title: session.title),
        ),
      ),
    );
  } on ApiException catch (e) {
    messenger.showSnackBar(SnackBar(content: Text(e.message)));
  } catch (_) {
    messenger.showSnackBar(SnackBar(content: Text(l.practiceStartFailed)));
  }
}

/// The player takes an [ExamModel]; it loads everything else by id.
ExamModel practiceSessionExam({required String id, required String title}) =>
    ExamModel(
      id: id,
      title: title,
      subjectId: '',
      subjectName: '',
      date: DateTime.now(),
      durationMinutes: 0,
      totalMarks: 0,
      passingMarks: 0,
      status: 'IN_PROGRESS',
      questions: const [],
      submissionStatus: 'IN_PROGRESS',
    );

/// Asks for a chapter and how many questions, then starts the practice.
Future<void> showStartPracticeSheet(BuildContext context) async {
  final choice = await showModalBottomSheet<_Choice>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    backgroundColor: AppTheme.card(context),
    builder: (_) => const _StartPracticeSheet(),
  );
  if (choice == null || !context.mounted) return;
  await startSelfPractice(
    context,
    examId: choice.examId,
    numberOfQuestions: choice.count,
    mistakesOnly: choice.mistakesOnly,
  );
}

typedef _Choice = ({String examId, int count, bool mistakesOnly});

class _StartPracticeSheet extends StatefulWidget {
  const _StartPracticeSheet();

  @override
  State<_StartPracticeSheet> createState() => _StartPracticeSheetState();
}

class _StartPracticeSheetState extends State<_StartPracticeSheet> {
  static const _counts = [10, 20, 30];

  late Future<List<PracticeSource>> _sources = _load();
  PracticeSource? _selected;
  String? _subject;
  int _count = _counts.first;
  bool _mistakesOnly = false;

  Future<List<PracticeSource>> _load() =>
      context.read<ExamsRepository>().getPracticeSources(
        context.read<AuthBloc>().state.session?.accessToken ?? '',
      );

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final soft = TextStyle(fontSize: 14, color: AppTheme.inkSoft(context));
    return SafeArea(
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * 0.8,
        ),
        child: FutureBuilder<List<PracticeSource>>(
          future: _sources,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const SizedBox(
                height: 200,
                child: Center(child: CircularProgressIndicator()),
              );
            }
            final sources = snapshot.data;
            if (sources == null || sources.isEmpty) {
              return Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: double.infinity,
                      child: Text(
                        snapshot.hasError
                            ? l.practiceLoadFailed
                            : l.practiceNothingYet,
                        textAlign: TextAlign.center,
                        style: soft,
                      ),
                    ),
                    if (snapshot.hasError) ...[
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: () => setState(() => _sources = _load()),
                        child: Text(l.revisionRetry),
                      ),
                    ],
                  ],
                ),
              );
            }
            // The server sends the student's own subjects first, in study
            // order, and older tests of other subjects after them.
            final subjects = {for (final s in sources) s.subject}.toList();
            final subject = _subject ?? subjects.first;
            final shown = [
              for (final s in sources)
                if (s.subject == subject) s,
            ];
            return _form(
              l,
              subjects,
              subject,
              shown,
              _selected ?? shown.first,
              soft,
            );
          },
        ),
      ),
    );
  }

  Widget _choiceChip(String text, bool selected, VoidCallback onTap) =>
      ChoiceChip(
        label: Text(text),
        selected: selected,
        showCheckmark: false,
        selectedColor: AppTheme.primary,
        backgroundColor: AppTheme.card(context),
        side: BorderSide(
          color: selected ? AppTheme.primary : AppTheme.line(context),
        ),
        labelStyle: TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w700,
          color: selected ? Colors.white : AppTheme.ink(context),
        ),
        onSelected: (_) => onTap(),
      );

  Widget _form(
    AppLocalizations l,
    List<String> subjects,
    String subject,
    List<PracticeSource> sources,
    PracticeSource selected,
    TextStyle soft,
  ) {
    final mistakesOnly = _mistakesOnly && selected.mistakes > 0;
    Widget label(String text) => Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.w800,
          color: AppTheme.ink(context),
        ),
      ),
    );
    // On a short screen the subjects scroll with the chapters, or nothing
    // would be left for the list.
    final compact = MediaQuery.sizeOf(context).height < 700;
    final head = [
      if (subjects.length > 1) ...[
        label(l.practiceChooseSubject),
        SingleChildScrollView(
          // Keeps its place when the list below is rebuilt.
          key: const PageStorageKey('practice-subjects'),
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Row(
            children: [
              for (final s in subjects)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: _choiceChip(
                    revisionSubjectName(l, s),
                    s == subject,
                    () {
                      if (s == subject) return;
                      setState(() {
                        _subject = s;
                        // The chosen chapter must be one that is on screen.
                        _selected = null;
                        _mistakesOnly = false;
                      });
                    },
                  ),
                ),
            ],
          ),
        ),
      ],
      label(l.practiceChooseChapter),
    ];
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (!compact) ...head,
        Flexible(
          child: ListView(
            // A new subject starts at the top of its list.
            key: ValueKey(subject),
            shrinkWrap: true,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            children: [
              if (compact) ...head,
              for (final s in sources)
                () {
                  final (:name, :series) = splitTitle(s.title);
                  final isSelected = s.examId == selected.examId;
                  return ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 8),
                    selected: isSelected,
                    leading: Icon(
                      isSelected
                          ? Icons.radio_button_checked_rounded
                          : Icons.radio_button_off_rounded,
                      color: isSelected
                          ? AppTheme.brandInk(context)
                          : AppTheme.inkSoft(context),
                    ),
                    title: Text(
                      name,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.ink(context),
                      ),
                    ),
                    subtitle: Text(
                      [
                        ?series,
                        l.practiceQuestionCount(s.totalQuestions),
                      ].join(' · '),
                      style: soft.copyWith(fontSize: 13),
                    ),
                    onTap: () => setState(() => _selected = s),
                  );
                }(),
            ],
          ),
        ),
        if (selected.mistakes > 0)
          SwitchListTile(
            contentPadding: const EdgeInsets.symmetric(horizontal: 20),
            value: mistakesOnly,
            onChanged: (v) => setState(() => _mistakesOnly = v),
            title: Text(
              l.practiceMistakesOnly(selected.mistakes),
              style: TextStyle(fontSize: 14, color: AppTheme.ink(context)),
            ),
          ),
        label(l.practiceHowMany),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Wrap(
            spacing: 8,
            children: [
              for (final n in _counts)
                _choiceChip(
                  '$n',
                  _count == n,
                  () => setState(() => _count = n),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
          child: FilledButton(
            onPressed: () => Navigator.pop<_Choice>(context, (
              examId: selected.examId,
              count: _count,
              mistakesOnly: mistakesOnly,
            )),
            style: FilledButton.styleFrom(
              minimumSize: const Size.fromHeight(50),
              textStyle: Theme.of(
                context,
              ).textTheme.labelLarge?.copyWith(fontSize: 15),
            ),
            child: Text(l.practiceStart),
          ),
        ),
      ],
    );
  }
}

/// Full-width practice button that cannot be tapped twice while it starts.
class PracticeButton extends StatefulWidget {
  const PracticeButton({super.key, required this.label, required this.onStart});

  final String label;
  final Future<void> Function() onStart;

  @override
  State<PracticeButton> createState() => _PracticeButtonState();
}

class _PracticeButtonState extends State<PracticeButton> {
  bool _busy = false;

  Future<void> _tap() async {
    setState(() => _busy = true);
    await widget.onStart();
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) => FilledButton(
    onPressed: _busy ? null : _tap,
    style: FilledButton.styleFrom(
      minimumSize: const Size.fromHeight(48),
      textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(fontSize: 15),
    ),
    child: Text(widget.label, textAlign: TextAlign.center),
  );
}
