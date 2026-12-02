import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/courses/data/models/test_schedule_model.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// Course test-series planner (date, test type, per-subject syllabus), the
/// same schedule the website shows. Collapsed it lists the next few tests;
/// "Show full schedule" expands to every test.
class TestSchedulePlanner extends StatefulWidget {
  const TestSchedulePlanner({super.key, required this.schedule, this.now});

  final TestScheduleModel schedule;

  /// Injectable clock for tests.
  final DateTime? now;

  /// How many upcoming tests the collapsed view shows.
  static const collapsedCount = 4;

  @override
  State<TestSchedulePlanner> createState() => _TestSchedulePlannerState();
}

class _TestSchedulePlannerState extends State<TestSchedulePlanner> {
  bool _expanded = false;

  static final _dateFmt = DateFormat('dd MMM');
  static final _dayFmt = DateFormat('EEE');

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final schedule = widget.schedule;
    final rows = schedule.rows;
    final today = istDate(widget.now ?? DateTime.now());
    final next = schedule.nextIndex(today);

    // Collapsed: start at the next test (or the last few when the series is over).
    final start = next >= 0
        ? next
        : (rows.length - TestSchedulePlanner.collapsedCount).clamp(
            0,
            rows.length,
          );
    final visible = _expanded
        ? List.generate(rows.length, (i) => i)
        : List.generate(
            (rows.length - start).clamp(0, TestSchedulePlanner.collapsedCount),
            (i) => start + i,
          );

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AppTheme.primary.withValues(alpha: 0.15)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _header(l10n, next >= 0 ? rows[next] : null),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 6),
            child: Row(
              children: [
                _stat(rows.length, l10n.plannerStatTotal),
                _stat(schedule.countOf('MINOR'), l10n.plannerStatMinor),
                _stat(schedule.countOf('MAJOR'), l10n.plannerStatMajor),
                _stat(
                  schedule.countOf('FULL') + schedule.countOf('SUBJECT'),
                  l10n.plannerStatFull,
                ),
              ],
            ),
          ),
          for (final i in visible)
            _TestCard(
              row: rows[i],
              subjects: schedule.subjects,
              isNext: i == next,
              isDone: next == -1 || i < next,
              dateLabel:
                  '${_dateFmt.format(rows[i].date)} · ${_dayFmt.format(rows[i].date)}',
              doneLabel: l10n.plannerCompleted,
            ),
          if (rows.length > visible.length || _expanded)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 14),
              child: TextButton.icon(
                onPressed: () => setState(() => _expanded = !_expanded),
                icon: Icon(
                  _expanded
                      ? Icons.keyboard_arrow_up_rounded
                      : Icons.keyboard_arrow_down_rounded,
                  color: AppTheme.primary,
                ),
                label: Text(
                  _expanded
                      ? l10n.plannerShowLess
                      : l10n.plannerShowAll(rows.length),
                  style: const TextStyle(
                    color: AppTheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            )
          else
            const SizedBox(height: 10),
        ],
      ),
    );
  }

  Widget _header(AppLocalizations l10n, TestScheduleRow? next) {
    final schedule = widget.schedule;
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 18),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [AppTheme.primary, Color(0xFF014430)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const PhosphorIcon(
                PhosphorIcons.calendarDots,
                size: 14,
                color: AppTheme.accent,
              ),
              const SizedBox(width: 6),
              Text(
                l10n.plannerEyebrow.toUpperCase(),
                style: const TextStyle(
                  color: AppTheme.accent,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.4,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            schedule.title.isNotEmpty
                ? schedule.title
                : l10n.plannerDefaultTitle,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w800,
              height: 1.2,
            ),
          ),
          if (schedule.subtitle.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              schedule.subtitle,
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.8),
                fontSize: 12.5,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.white.withValues(alpha: 0.18)),
            ),
            child: Text(
              next == null
                  ? l10n.plannerAllDone
                  : l10n.plannerNextTest(
                      next.testType,
                      '${_dateFmt.format(next.date)}, ${_dayFmt.format(next.date)}',
                    ),
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _stat(int value, String label) {
    return Expanded(
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 3),
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
        decoration: BoxDecoration(
          color: AppTheme.primary.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          children: [
            Text(
              '$value',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: AppTheme.brandInk(context),
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 2,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: AppTheme.inkSoft(context),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _TestCard extends StatelessWidget {
  const _TestCard({
    required this.row,
    required this.subjects,
    required this.isNext,
    required this.isDone,
    required this.dateLabel,
    required this.doneLabel,
  });

  final TestScheduleRow row;
  final List<String> subjects;
  final bool isNext;
  final bool isDone;
  final String dateLabel;
  final String doneLabel;

  @override
  Widget build(BuildContext context) {
    // Majors / full mocks get the emerald chip, full-subject tests amber.
    final strong = row.kind == 'MAJOR' || row.kind == 'FULL';
    final subject = row.kind == 'SUBJECT';
    final chipBg = strong
        ? AppTheme.primary
        : subject
        ? AppTheme.accent
        : AppTheme.primary.withValues(alpha: 0.08);
    final chipFg = strong
        ? Colors.white
        : subject
        ? const Color(0xFF3D2A00)
        : AppTheme.primary;
    final tint = strong
        ? AppTheme.primary.withValues(alpha: 0.05)
        : subject
        ? AppTheme.accent.withValues(alpha: 0.08)
        : AppTheme.card(context);

    return Opacity(
      opacity: isDone ? 0.6 : 1,
      child: Container(
        margin: const EdgeInsets.fromLTRB(14, 8, 14, 0),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: tint,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isNext ? AppTheme.accent : AppTheme.line(context),
            width: isNext ? 2 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: chipBg,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    row.testType,
                    style: TextStyle(
                      color: chipFg,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                if (isDone) ...[
                  const SizedBox(width: 6),
                  Icon(
                    Icons.check_circle_rounded,
                    size: 16,
                    color: AppTheme.success,
                    semanticLabel: doneLabel,
                  ),
                ],
                const Spacer(),
                Text(
                  dateLabel,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: AppTheme.inkSoft(context),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (row.isMerged)
              Text(
                row.syllabus.isEmpty ? '' : row.syllabus.first,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                  color: AppTheme.brandInk(context),
                ),
              )
            else
              for (var i = 0; i < subjects.length; i++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        subjects[i].toUpperCase(),
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.8,
                          color: AppTheme.inkSoft(context),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        i < row.syllabus.length && row.syllabus[i].isNotEmpty
                            ? row.syllabus[i]
                            : '—',
                        style: TextStyle(
                          fontSize: 13.5,
                          height: 1.35,
                          color: AppTheme.ink(context),
                        ),
                      ),
                    ],
                  ),
                ),
          ],
        ),
      ),
    );
  }
}
