import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/courses/data/models/test_schedule_model.dart';
import 'package:lms/l10n/app_localizations.dart';

/// Course test-series planner, same design as the website: a series map of
/// every test, a one-line legend per test type, then the schedule in blocks
/// (minors closed by a major) and a compact final sprint. Collapsed it shows
/// only the block with the next test; "Show full schedule" opens the rest.
class TestSchedulePlanner extends StatefulWidget {
  const TestSchedulePlanner({super.key, required this.schedule, this.now});

  final TestScheduleModel schedule;

  /// Injectable clock for tests.
  final DateTime? now;

  @override
  State<TestSchedulePlanner> createState() => _TestSchedulePlannerState();
}

const _emerald = AppTheme.primary;
const _amber = AppTheme.accent;
const _deepInk = Color(0xFF003B2A);
const _headerSoft = Color(0xFFCFE6DB);

/// One colour per test kind, always shown next to its written name.
class _KindStyle {
  const _KindStyle(this.segment, this.chipBg, this.chipFg);
  final Color segment;
  final Color chipBg;
  final Color chipFg;
}

const _kinds = <String, _KindStyle>{
  'MINOR': _KindStyle(Color(0xFF9CCBB6), Color(0xFFE8F3EE), _emerald),
  // White on the emerald header: an emerald segment would vanish into it.
  'MAJOR': _KindStyle(Colors.white, _emerald, Colors.white),
  'FULL': _KindStyle(_amber, _amber, Color(0xFF3D2A00)),
  'SUBJECT': _KindStyle(
    Color(0xFFF2C76B),
    Color(0xFFFCEFD0),
    Color(0xFF6B4A00),
  ),
};
_KindStyle _kind(String k) => _kinds[k] ?? _kinds['MINOR']!;

// Subject accents help find "my subject" down a long list; the name is always shown.
const _subjectDots = [
  Color(0xFF0EA5E9),
  Color(0xFFF97316),
  Color(0xFF059669),
  Color(0xFFF43F5E),
  Color(0xFF8B5CF6),
  Color(0xFF14B8A6),
];

class _TestSchedulePlannerState extends State<TestSchedulePlanner> {
  bool _expanded = false;

  static final _day = DateFormat('d');
  static final _month = DateFormat('MMM');
  static final _weekday = DateFormat('EEE');
  static final _dayMonth = DateFormat('d MMM');

  String _countdown(AppLocalizations l10n, DateTime target, DateTime today) {
    final days = target.difference(today).inDays;
    if (days <= 0) return l10n.plannerToday;
    if (days == 1) return l10n.plannerTomorrow;
    return l10n.plannerInDays(days);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final schedule = widget.schedule;
    final rows = schedule.rows;
    final today = istDate(widget.now ?? DateTime.now());
    final next = schedule.nextIndex(today);
    final done = next == -1 ? rows.length : next;
    bool isDone(int i) => next == -1 || i < next;

    final groups = schedule.groups();
    // Collapsed: only the group holding the next test (or the last group).
    final focus = next == -1
        ? groups.length - 1
        : groups.indexWhere((g) => g.indexes.contains(next));
    final shown = _expanded ? groups : [groups[focus < 0 ? 0 : focus]];

    var blockNo = 0;
    final blockNumbers = <TestScheduleGroup, int>{
      for (final g in groups)
        if (g.kind == TestScheduleGroupKind.block) g: ++blockNo,
    };

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.isDarkOf(context)
            ? AppTheme.darkSurface
            : const Color(0xFFF6FAF7),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: _emerald.withValues(alpha: 0.12)),
        boxShadow: [
          BoxShadow(
            color: _emerald.withValues(alpha: 0.12),
            blurRadius: 24,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _header(l10n, today, next, done, isDone),
          _legend(l10n),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 18, 14, 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final g in shown) ...[
                  _groupSection(l10n, g, blockNumbers[g], next, isDone, today),
                  const SizedBox(height: 18),
                ],
              ],
            ),
          ),
          if (groups.length > 1)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
              child: TextButton.icon(
                onPressed: () => setState(() => _expanded = !_expanded),
                icon: Icon(
                  _expanded
                      ? Icons.keyboard_arrow_up_rounded
                      : Icons.keyboard_arrow_down_rounded,
                  color: _emerald,
                ),
                label: Text(
                  _expanded
                      ? l10n.plannerShowLess
                      : l10n.plannerShowAll(rows.length),
                  style: const TextStyle(
                    color: _emerald,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _header(
    AppLocalizations l10n,
    DateTime today,
    int next,
    int done,
    bool Function(int) isDone,
  ) {
    final schedule = widget.schedule;
    final rows = schedule.rows;
    final nextRow = next >= 0 ? rows[next] : null;
    return Container(
      color: _emerald,
      padding: const EdgeInsets.fromLTRB(18, 20, 18, 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            schedule.title.isNotEmpty
                ? schedule.title
                : l10n.plannerDefaultTitle,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 21,
              fontWeight: FontWeight.w800,
              height: 1.2,
            ),
          ),
          if (schedule.subtitle.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              schedule.subtitle,
              style: const TextStyle(color: _headerSoft, fontSize: 12.5),
            ),
          ],
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withValues(alpha: 0.15)),
            ),
            child: nextRow == null
                ? Text(
                    l10n.plannerAllDone,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                : Row(
                    children: [
                      const Icon(
                        Icons.schedule_rounded,
                        color: Color(0xFFF4C04E),
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${l10n.plannerNextLabel} · ${_countdown(l10n, nextRow.date, today)}',
                              style: const TextStyle(
                                color: _headerSoft,
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text.rich(
                              TextSpan(
                                text: nextRow.testType,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                ),
                                children: [
                                  TextSpan(
                                    text:
                                        ' · ${_weekday.format(nextRow.date)}, ${_dayMonth.format(nextRow.date)}',
                                    style: const TextStyle(
                                      color: _headerSoft,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 15,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
          ),
          const SizedBox(height: 16),
          // Series map: every test as one segment, coloured by type.
          Semantics(
            label: l10n.plannerProgress(done, rows.length),
            child: Row(
              children: [
                for (var i = 0; i < rows.length; i++)
                  Expanded(
                    child: Container(
                      height: 12,
                      margin: const EdgeInsets.symmetric(horizontal: 1.2),
                      decoration: BoxDecoration(
                        color: _kind(
                          rows[i].kind,
                        ).segment.withValues(alpha: isDone(i) ? 0.35 : 1),
                        borderRadius: BorderRadius.circular(3),
                        border: i == next
                            ? Border.all(color: Colors.white, width: 2)
                            : null,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          DefaultTextStyle.merge(
            style: const TextStyle(
              color: _headerSoft,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
            child: Row(
              children: [
                Text(_dayMonth.format(rows.first.date)),
                Expanded(
                  child: Text(
                    l10n.plannerProgress(done, rows.length),
                    textAlign: TextAlign.center,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Text(_dayMonth.format(rows.last.date)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _legend(AppLocalizations l10n) {
    final schedule = widget.schedule;
    final entries = <(String, String, String)>[
      ('MINOR', l10n.plannerKindMinor, l10n.plannerKindMinorWhat),
      ('MAJOR', l10n.plannerKindMajor, l10n.plannerKindMajorWhat),
      ('FULL', l10n.plannerKindFull, l10n.plannerKindFullWhat),
      ('SUBJECT', l10n.plannerKindSubject, l10n.plannerKindSubjectWhat),
    ].where((e) => schedule.countOf(e.$1) > 0).toList();
    return Container(
      color: AppTheme.card(context),
      padding: const EdgeInsets.fromLTRB(18, 14, 18, 14),
      child: Column(
        children: [
          for (final e in entries)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    margin: const EdgeInsets.only(top: 4),
                    width: 11,
                    height: 11,
                    decoration: BoxDecoration(
                      color: e.$1 == 'MAJOR'
                          ? Colors.white
                          : _kind(e.$1).segment,
                      shape: BoxShape.circle,
                      border: e.$1 == 'MAJOR'
                          ? Border.all(color: _emerald, width: 2)
                          : null,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        text: e.$2,
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          color: AppTheme.brandInk(context),
                        ),
                        children: [
                          TextSpan(
                            text: ' — ${e.$3} (${schedule.countOf(e.$1)})',
                            style: TextStyle(
                              fontWeight: FontWeight.w500,
                              color: AppTheme.inkSoft(context),
                            ),
                          ),
                        ],
                      ),
                      style: const TextStyle(fontSize: 13, height: 1.35),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _groupSection(
    AppLocalizations l10n,
    TestScheduleGroup group,
    int? blockNo,
    int next,
    bool Function(int) isDone,
    DateTime today,
  ) {
    final rows = widget.schedule.rows;
    final first = rows[group.indexes.first];
    final last = rows[group.indexes.last];
    final range =
        '${_dayMonth.format(first.date)} – ${_dayMonth.format(last.date)}';
    final groupDone = group.indexes.every(isDone);
    final current = group.indexes.contains(next);

    final String title;
    final String note;
    switch (group.kind) {
      case TestScheduleGroupKind.block:
        title = l10n.plannerBlockTitle(blockNo ?? 1);
        note = l10n.plannerBlockNote(
          group.indexes.where((i) => rows[i].kind == 'MINOR').length,
          last.testType,
        );
      case TestScheduleGroupKind.sprint:
        title = l10n.plannerSprintTitle;
        note = l10n.plannerSprintNote(group.indexes.length);
      case TestScheduleGroupKind.rest:
        title = l10n.plannerRestTitle;
        note = '';
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Text(
              title,
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: AppTheme.isDarkOf(context) ? Colors.white : _deepInk,
              ),
            ),
            const SizedBox(width: 8),
            if (groupDone)
              _pill(
                l10n.plannerCompleted,
                const Color(0xFFD1FAE5),
                const Color(0xFF065F46),
              )
            else if (current)
              _pill(
                l10n.plannerBlockNow,
                const Color(0xFFFCEFD0),
                const Color(0xFF6B4A00),
              ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          note.isEmpty ? range : '$range · $note',
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: AppTheme.inkSoft(context),
          ),
        ),
        const SizedBox(height: 10),
        if (group.kind == TestScheduleGroupKind.sprint)
          LayoutBuilder(
            builder: (context, constraints) {
              // Two tiles per row on phones, more on wider screens.
              final perRow = constraints.maxWidth >= 560 ? 4 : 2;
              final tileWidth =
                  (constraints.maxWidth - 8 * (perRow - 1)) / perRow;
              return Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final i in group.indexes)
                    SizedBox(
                      width: tileWidth,
                      child: _sprintTile(l10n, rows[i], i == next, isDone(i)),
                    ),
                ],
              );
            },
          )
        else
          for (final i in group.indexes)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _testCard(l10n, rows[i], i == next, isDone(i), today),
            ),
      ],
    );
  }

  Widget _pill(String text, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        text,
        style: TextStyle(color: fg, fontSize: 11, fontWeight: FontWeight.w800),
      ),
    );
  }

  Widget _chip(TestScheduleRow row, {double size = 12}) {
    final k = _kind(row.kind);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: k.chipBg,
        borderRadius: BorderRadius.circular(7),
      ),
      child: Text(
        row.testType,
        style: TextStyle(
          color: k.chipFg,
          fontSize: size,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }

  Widget _testCard(
    AppLocalizations l10n,
    TestScheduleRow row,
    bool isNext,
    bool isDone,
    DateTime today,
  ) {
    final major = row.kind == 'MAJOR';
    final emphasis = major || isNext;
    final subjects = widget.schedule.subjects;
    final bg = isNext
        ? const Color(0xFFFFFBF0)
        : major
        ? const Color(0xFFEAF4EF)
        : AppTheme.card(context);
    return Opacity(
      opacity: isDone ? 0.55 : 1,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: isNext
                ? _amber
                : major
                ? _emerald.withValues(alpha: 0.2)
                : _emerald.withValues(alpha: 0.10),
            width: isNext ? 2 : 1,
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Date block
            Container(
              width: 54,
              padding: const EdgeInsets.symmetric(vertical: 8),
              decoration: BoxDecoration(
                color: emphasis ? _emerald : Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: emphasis
                    ? null
                    : Border.all(color: _emerald.withValues(alpha: 0.15)),
              ),
              child: DefaultTextStyle.merge(
                style: TextStyle(color: emphasis ? Colors.white : _deepInk),
                child: Column(
                  children: [
                    Text(
                      _month.format(row.date).toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      _day.format(row.date),
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        height: 1.2,
                      ),
                    ),
                    Text(
                      _weekday.format(row.date),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 6,
                    runSpacing: 4,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      _chip(row),
                      if (isNext)
                        _pill(
                          '${l10n.plannerNextBadge} · ${_countdown(l10n, row.date, today)}',
                          _amber,
                          const Color(0xFF3D2A00),
                        ),
                      if (isDone)
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.check_rounded,
                              size: 14,
                              color: Color(0xFF047857),
                            ),
                            const SizedBox(width: 2),
                            Text(
                              l10n.plannerCompleted,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF047857),
                              ),
                            ),
                          ],
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (row.isMerged)
                    Text(
                      row.syllabus.isEmpty ? '' : row.syllabus.first,
                      style: TextStyle(
                        fontSize: 13.5,
                        fontWeight: major ? FontWeight.w800 : FontWeight.w500,
                        color: major ? _emerald : AppTheme.ink(context),
                      ),
                    )
                  else
                    for (var j = 0; j < subjects.length; j++)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 7),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              margin: const EdgeInsets.only(top: 5),
                              width: 6,
                              height: 6,
                              decoration: BoxDecoration(
                                color: _subjectDots[j % _subjectDots.length],
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    subjects[j].toUpperCase(),
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.6,
                                      color: AppTheme.inkSoft(context),
                                    ),
                                  ),
                                  Text(
                                    j < row.syllabus.length &&
                                            row.syllabus[j].isNotEmpty
                                        ? row.syllabus[j]
                                        : '—',
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      height: 1.3,
                                      color: AppTheme.ink(context),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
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

  Widget _sprintTile(
    AppLocalizations l10n,
    TestScheduleRow row,
    bool isNext,
    bool isDone,
  ) {
    return Opacity(
      opacity: isDone ? 0.55 : 1,
      child: Container(
        padding: const EdgeInsets.all(11),
        decoration: BoxDecoration(
          color: isNext ? const Color(0xFFFFF8E6) : AppTheme.card(context),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isNext ? _amber : _emerald.withValues(alpha: 0.10),
            width: isNext ? 2 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                // The chip takes the free width so long names wrap between words.
                Expanded(
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: _chip(row, size: 11),
                  ),
                ),
                const SizedBox(width: 4),
                if (isDone)
                  Icon(
                    Icons.check_rounded,
                    size: 15,
                    color: const Color(0xFF047857),
                    semanticLabel: l10n.plannerCompleted,
                  ),
                if (isNext)
                  _pill(l10n.plannerNextBadge, _amber, const Color(0xFF3D2A00)),
              ],
            ),
            const SizedBox(height: 8),
            Text.rich(
              TextSpan(
                text: _dayMonth.format(row.date),
                style: TextStyle(
                  fontWeight: FontWeight.w800,
                  color: AppTheme.isDarkOf(context) ? Colors.white : _deepInk,
                ),
                children: [
                  TextSpan(
                    text: ' · ${_weekday.format(row.date)}',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: AppTheme.inkSoft(context),
                    ),
                  ),
                ],
              ),
              style: const TextStyle(fontSize: 13.5),
            ),
            if (row.kind == 'SUBJECT' && row.syllabus.isNotEmpty) ...[
              const SizedBox(height: 2),
              Text(
                row.syllabus.first,
                style: TextStyle(
                  fontSize: 11.5,
                  color: AppTheme.inkSoft(context),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
