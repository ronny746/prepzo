import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/courses/data/models/batch_model.dart';
import 'package:lms/features/courses/data/models/course_model.dart';
import 'package:lms/features/courses/presentation/cubit/courses_cubit.dart';
import 'package:lms/features/courses/presentation/cubit/courses_state.dart';
import 'package:lms/features/dashboard/presentation/main_layout_screen.dart';
import 'package:lms/features/dashboard/presentation/widgets/home_slider.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:lms/routes/app_router.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// A course on Home; [batchId] is set when the student is enrolled in it.
typedef HomeCourse = ({CourseModel course, String? batchId});

/// The student's own courses first, then the ones they can still buy. A bought
/// course that is no longer on sale is kept, and no course is listed twice.
List<HomeCourse> homeCourses(
  List<CourseModel> courses,
  List<BatchModel> batches,
) {
  String key(String? name) => (name ?? '').trim().toLowerCase();
  bool isFor(BatchModel b, CourseModel c) =>
      (c.id.isNotEmpty && b.courseId == c.id) ||
      (key(c.name).isNotEmpty && key(b.courseName) == key(c.name));

  final unique = <CourseModel>[];
  for (final c in courses) {
    if (unique.any((u) => u.id == c.id || key(u.name) == key(c.name))) continue;
    unique.add(c);
  }
  final own = <HomeCourse>[];
  for (final b in batches) {
    final course =
        unique.where((c) => isFor(b, c)).firstOrNull ??
        CourseModel(id: b.courseId ?? '', name: b.courseName ?? b.name);
    // Two batches of one course are one card; a batch whose course is unknown
    // has no id to compare and always gets its own.
    if (course.id.isNotEmpty && own.any((o) => o.course.id == course.id)) {
      continue;
    }
    own.add((course: course, batchId: b.id));
  }
  return [
    ...own,
    for (final c in unique)
      if (!batches.any((b) => isFor(b, c))) (course: c, batchId: null),
  ];
}

/// Full-width slider of courses on the student's Home page.
class HomeCoursesSlider extends StatefulWidget {
  const HomeCoursesSlider({
    super.key,
    required this.header,
    this.sidePadding = 16,
  });

  /// Title row, shown only when there are courses to show.
  final Widget header;

  /// Space at both sides of the title and of each card.
  final double sidePadding;

  @override
  State<HomeCoursesSlider> createState() => _HomeCoursesSliderState();
}

class _HomeCoursesSliderState extends State<HomeCoursesSlider> {
  @override
  void initState() {
    super.initState();
    final cubit = context.read<CoursesCubit>();
    if (cubit.state.status != CoursesStatus.initial) return;
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) cubit.loadCoursesAndBatches(token);
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<CoursesCubit>().state;
    final side = widget.sidePadding;
    final items = homeCourses(state.courses, state.myBatches);
    // Grows with the phone's text size, so nothing is cut off.
    final height = 118 + MediaQuery.textScalerOf(context).scale(104);

    if (items.isEmpty) {
      final waiting =
          state.status == CoursesStatus.initial ||
          state.status == CoursesStatus.loading;
      if (!waiting) return const SizedBox.shrink();
      return Padding(
        padding: EdgeInsets.fromLTRB(side, 0, side, 20),
        child: Container(
          height: height,
          decoration: BoxDecoration(
            color: AppTheme.soft(context),
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      );
    }

    return Column(
      children: [
        Padding(
          padding: EdgeInsets.symmetric(horizontal: side),
          child: widget.header,
        ),
        HomeSlider(
          itemCount: items.length,
          height: height,
          itemBuilder: (_, i) => Padding(
            padding: EdgeInsets.symmetric(horizontal: side),
            child: _CourseCard(item: items[i]),
          ),
        ),
        const SizedBox(height: 20),
      ],
    );
  }
}

class _CourseCard extends StatelessWidget {
  const _CourseCard({required this.item});

  final HomeCourse item;

  CourseModel get course => item.course;

  /// An own course opens in the Study tab, any other one on its page.
  void _open(BuildContext context) {
    final batchId = item.batchId;
    final layout = context.findAncestorStateOfType<MainLayoutScreenState>();
    if (batchId != null && (layout?.openStudyCourse(batchId) ?? false)) return;
    Navigator.pushNamed(
      context,
      course.id.isEmpty ? AppRoutes.courses : AppRoutes.courseDetail,
      arguments: course.id.isEmpty ? null : course.id,
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final enrolled = item.batchId != null;
    final look = _lookOf(course);
    final points = course.features
        .map((f) => f.trim())
        .where((f) => f.isNotEmpty)
        .take(2)
        .toList();
    if (points.isEmpty) {
      final about = (course.subtitle ?? course.description ?? '').trim();
      if (about.isNotEmpty) points.add(about);
    }

    return Material(
      color: AppTheme.card(context),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: AppTheme.line(context)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _open(context),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: _CardHeader(
                course: course,
                look: look,
                enrolled: enrolled,
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (final point in points) _Point(text: point),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        flex: 2,
                        child: enrolled
                            ? _Status(text: l.homeCourseEnrolled)
                            : _Price(course: course),
                      ),
                      const SizedBox(width: 8),
                      // Large text shrinks the label instead of overflowing.
                      Expanded(
                        flex: 3,
                        child: Align(
                          alignment: Alignment.centerRight,
                          child: FilledButton(
                            onPressed: () => _open(context),
                            style: FilledButton.styleFrom(
                              backgroundColor: AppTheme.primary,
                              foregroundColor: Colors.white,
                              minimumSize: const Size(0, 44),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Text(
                                enrolled ? l.homeCourseStudy : l.homeCourseView,
                                style: TextStyle(
                                  fontFamily: Theme.of(
                                    context,
                                  ).textTheme.bodyMedium?.fontFamily,
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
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

typedef _Look = ({IconData icon, Color color});

/// Icon and colour of a course by its exam, so the cards can be told apart.
/// A colour the admin picked is kept; only the default brand green changes.
_Look _lookOf(CourseModel course) {
  final text = '${course.targetExam} ${course.tag} ${course.name}'
      .toUpperCase();
  final _Look look = text.contains('NURSING')
      ? (icon: PhosphorIcons.firstAidKitFill, color: const Color(0xFF7A2E4D))
      : text.contains('NEET')
      ? (icon: PhosphorIcons.stethoscopeFill, color: const Color(0xFF12407A))
      : text.contains('JEE')
      ? (icon: PhosphorIcons.atomFill, color: AppTheme.primary)
      : (icon: PhosphorIcons.graduationCapFill, color: AppTheme.primary);
  final picked = AppTheme.courseColor(course.color);
  return picked == AppTheme.primary ? look : (icon: look.icon, color: picked);
}

/// Coloured top of a course card: exam, offer and name.
class _CardHeader extends StatelessWidget {
  const _CardHeader({
    required this.course,
    required this.look,
    required this.enrolled,
  });

  final CourseModel course;
  final _Look look;
  final bool enrolled;

  @override
  Widget build(BuildContext context) {
    final tag = (course.tag ?? '').trim();
    final was = course.actualFee ?? 0;
    final off = !enrolled && was > course.fee
        ? ((was - course.fee) * 100 / was).round()
        : 0;
    // White text needs a dark ground, also under a light admin colour.
    final top = Color.lerp(
      look.color,
      Colors.black,
      look.color.computeLuminance() > 0.18 ? 0.5 : 0,
    )!;

    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [top, Color.lerp(top, Colors.black, 0.4)!],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -14,
            bottom: -18,
            child: Icon(
              look.icon,
              size: 112,
              color: Colors.white.withValues(alpha: 0.14),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    if (tag.isNotEmpty)
                      Flexible(
                        child: _Pill(
                          text: tag,
                          color: Colors.white.withValues(alpha: 0.18),
                          ink: Colors.white,
                        ),
                      ),
                    if (off > 0) ...[
                      const SizedBox(width: 8),
                      _Pill(
                        text: AppLocalizations.of(
                          context,
                        )!.homeCourseOff('$off'),
                        color: AppTheme.secondary,
                        ink: Colors.black,
                      ),
                    ],
                  ],
                ),
                const Spacer(),
                Padding(
                  padding: const EdgeInsets.only(right: 56),
                  child: Text(
                    course.name.trim(),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 17,
                      height: 1.2,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.text, required this.color, required this.ink});

  final String text;
  final Color color;
  final Color ink;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(8),
    ),
    child: Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: ink),
    ),
  );
}

/// One thing the course gives.
class _Point extends StatelessWidget {
  const _Point({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 4),
    child: Row(
      children: [
        Icon(
          PhosphorIcons.checkBold,
          size: 13,
          color: AppTheme.brandInk(context),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            text,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13,
              height: 1.3,
              color: AppTheme.ink(context),
            ),
          ),
        ),
      ],
    ),
  );
}

class _Status extends StatelessWidget {
  const _Status({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Icon(
        PhosphorIcons.checkCircleFill,
        size: 18,
        color: AppTheme.brandInk(context),
      ),
      const SizedBox(width: 6),
      Flexible(
        child: Text(
          text,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: AppTheme.brandInk(context),
          ),
        ),
      ),
    ],
  );
}

class _Price extends StatelessWidget {
  const _Price({required this.course});

  final CourseModel course;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final was = course.actualFee;
    // Shrinks instead of pushing the button off a narrow card.
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Row(
        children: [
          Text(
            course.fee > 0
                ? l.homeCoursePrice('${course.fee}')
                : l.homeCourseFree,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: AppTheme.brandInk(context),
            ),
          ),
          if (was != null && was > course.fee) ...[
            const SizedBox(width: 6),
            Text(
              l.homeCoursePrice('$was'),
              style: TextStyle(
                fontSize: 12,
                decoration: TextDecoration.lineThrough,
                color: AppTheme.inkSoft(context),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
