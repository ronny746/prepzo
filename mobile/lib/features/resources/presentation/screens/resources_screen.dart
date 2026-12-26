import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:lms/core/constants/app_strings.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/core/utils/split_title.dart';
import 'package:lms/core/widgets/resource_viewer_screen.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/exams/presentation/screens/exam_player_screen.dart';
import 'package:lms/features/exams/presentation/screens/parent_exam_analysis_screen.dart';
import 'package:lms/features/resources/data/models/resource.dart';
import 'package:lms/features/resources/data/models/study_test.dart';
import 'package:lms/features/resources/presentation/cubit/resources_cubit.dart';
import 'package:lms/features/revision/data/revision_models.dart';
import 'package:lms/l10n/app_localizations.dart';
import 'package:lms/routes/app_router.dart';
import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';

/// One row of a folder: a file, or a test of the course.
typedef _Item = ({Resource? file, StudyTest? test, int? order});

class ResourcesScreen extends StatefulWidget {
  const ResourcesScreen({super.key});

  @override
  State<ResourcesScreen> createState() => ResourcesScreenState();
}

class ResourcesScreenState extends State<ResourcesScreen> {
  String _currentPath = '/';

  /// Tab chosen inside a folder; kept while moving between folders.
  bool _testsTab = false;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() {
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    return context.read<ResourcesCubit>().loadResources(token);
  }

  void _handleNavigate(String folderName) {
    final normalizedCurrent = _currentPath.endsWith('/')
        ? _currentPath
        : '$_currentPath/';
    setState(() {
      _currentPath = '$normalizedCurrent$folderName/';
    });
  }

  /// Back to the list of folders, used when another course is chosen.
  void goToTop() => setState(() => _currentPath = '/');

  /// Leaves the open folder; false when already at the top.
  bool goUp() {
    if (_currentPath == '/') return false;
    final parts = _currentPath.split('/').where((p) => p.isNotEmpty).toList();
    _handleBreadcrumbClick(parts.length - 2, parts);
    return true;
  }

  void _handleBreadcrumbClick(int index, List<String> parts) {
    if (index == -1) {
      setState(() => _currentPath = '/');
    } else {
      final newPath = '/${parts.sublist(0, index + 1).join('/')}/';
      setState(() => _currentPath = newPath);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final pathParts = _currentPath
        .split('/')
        .where((part) => part.isNotEmpty)
        .toList();

    return Scaffold(
      backgroundColor: AppTheme.page(context),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Outside the scroll view, so it stays in place.
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
              child: _buildHeader(context),
            ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: _loadData,
                child: SingleChildScrollView(
                  // Each folder opens at its top.
                  key: ValueKey(_currentPath),
                  physics: const AlwaysScrollableScrollPhysics(),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: BlocBuilder<ResourcesCubit, ResourcesState>(
                      builder: (context, state) {
                        if (state.status == ResourcesStatus.loading) {
                          return const Center(
                            child: Padding(
                              padding: EdgeInsets.only(top: 80.0),
                              child: CircularProgressIndicator(),
                            ),
                          );
                        }

                        // A plan without Study Materials is not a failure: show a
                        // neutral empty state instead of a red error.
                        final noStudyAccess =
                            state.error?.contains(
                              'access to Study Materials',
                            ) ??
                            false;
                        if (noStudyAccess) {
                          return Center(
                            child: Padding(
                              padding: const EdgeInsets.only(top: 80.0),
                              child: Column(
                                children: [
                                  const Icon(
                                    Icons.menu_book_outlined,
                                    size: 40,
                                    color: Colors.grey,
                                  ),
                                  const SizedBox(height: 12),
                                  const Text(
                                    AppStrings.studyNotInCourseTitle,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  const Text(
                                    AppStrings.studyNotInCourseBody,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(color: Colors.grey),
                                  ),
                                ],
                              ),
                            ),
                          );
                        }

                        if (state.error != null) {
                          // Never show raw error text (QA 7.2): a plan without
                          // study material gets an explanation, anything else a
                          // retry.
                          final locked =
                              state.locked ||
                              state.error!.toLowerCase().contains(
                                'current plan',
                              );
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              _buildStateMessage(
                                icon: locked
                                    ? PhosphorIcons.lockSimple
                                    : PhosphorIcons.cloudSlash,
                                title: locked
                                    ? 'Study material is not in your plan'
                                    : 'Could not load study materials',
                                message: locked
                                    ? 'Your current course does not include notes '
                                          'or videos. Your tests and practice are '
                                          'in the Practice tab.'
                                    : 'Check your internet connection and try '
                                          'again.',
                                actionLabel: locked
                                    ? 'Explore courses'
                                    : 'Retry',
                                onAction: locked
                                    ? () => Navigator.pushNamed(
                                        context,
                                        AppRoutes.courses,
                                      )
                                    : _loadData,
                              ),
                            ],
                          );
                        }

                        // Filter resources according to selected batch section
                        final filteredResources = state.resources.where((res) {
                          final isGlobal =
                              (res.batchId == null || res.batchId!.isEmpty) &&
                              res.batchIds.isEmpty;
                          if (state.selectedSection == 'global')
                            return isGlobal;
                          return isGlobal ||
                              res.batchId == state.selectedSection ||
                              res.batchIds.contains(state.selectedSection);
                        }).toList();

                        final tests = state.tests
                            .where(
                              (t) => t.batchIds.contains(state.selectedSection),
                            )
                            .toList();

                        // Folder explorer computation
                        final Set<String> folders = {};
                        final List<_Item> items = [];

                        for (final res in filteredResources) {
                          final resPath = res.folderPath.isNotEmpty
                              ? res.folderPath
                              : '/';
                          final normalizedResPath = resPath.startsWith('/')
                              ? resPath
                              : '/$resPath';
                          var finalResPath = normalizedResPath.endsWith('/')
                              ? normalizedResPath
                              : '$normalizedResPath/';
                          final normalizedCurrentPath =
                              _currentPath.endsWith('/')
                              ? _currentPath
                              : '$_currentPath/';

                          // A FOLDER record is a folder named by its title, located at
                          // its folderPath; it is never listed as a file. Treating it
                          // as a deeper path makes empty folders appear and open.
                          final isFolderRecord =
                              res.type.toUpperCase() == 'FOLDER';
                          if (isFolderRecord) {
                            // Why: an empty or slash-containing title would build a
                            // broken path, so skip it / flatten slashes.
                            final folderName = res.title.trim().replaceAll(
                              '/',
                              '-',
                            );
                            if (folderName.isEmpty) continue;
                            finalResPath = '$finalResPath$folderName/';
                            if (finalResPath == normalizedCurrentPath) continue;
                          }

                          if (finalResPath == normalizedCurrentPath) {
                            items.add((
                              file: res,
                              test: null,
                              order: res.order,
                            ));
                          } else if (finalResPath.startsWith(
                            normalizedCurrentPath,
                          )) {
                            final relativePath = finalResPath.substring(
                              normalizedCurrentPath.length,
                            );
                            final nextFolder = relativePath.split('/').first;
                            if (nextFolder.isNotEmpty) {
                              folders.add(nextFolder);
                            }
                          }
                        }

                        for (final test in tests) {
                          if (test.folderPath == _currentPath) {
                            items.add((
                              file: null,
                              test: test,
                              order: test.order,
                            ));
                          } else if (test.folderPath.startsWith(_currentPath)) {
                            folders.add(
                              test.folderPath
                                  .substring(_currentPath.length)
                                  .split('/')
                                  .first,
                            );
                          }
                        }

                        // The server sends the nursing folders in study order.
                        final inStudyOrder = state.myBatches.any(
                          (batch) =>
                              batch.id == state.selectedSection &&
                              batch.courseTargetExam == RevisionData.nursing,
                        );
                        final sortedFolders = folders.toList();
                        if (!inStudyOrder) sortedFolders.sort();
                        final rows = _byChapter(items);
                        final notes = rows
                            .where((i) => i.test == null)
                            .toList();
                        // Tabs only where there is something to choose between.
                        final hasBoth =
                            notes.isNotEmpty && notes.length < rows.length;
                        final shown = !hasBoth
                            ? rows
                            : _testsTab
                            ? rows.where((i) => i.test != null).toList()
                            : notes;

                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 8),

                            // Batch section selector chip bar ("My Classes")
                            _buildBatchSelector(state),

                            const SizedBox(height: 16),
                            _buildBreadcrumbs(pathParts),
                            const SizedBox(height: 20),

                            if (sortedFolders.isEmpty && rows.isEmpty)
                              Center(
                                child: Padding(
                                  padding: const EdgeInsets.only(
                                    top: 60,
                                    bottom: 40,
                                  ),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.all(16),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.withValues(
                                            alpha: 0.1,
                                          ),
                                          shape: BoxShape.circle,
                                        ),
                                        child: const PhosphorIcon(
                                          PhosphorIcons.folderOpen,
                                          size: 48,
                                          color: Colors.grey,
                                        ),
                                      ),
                                      const SizedBox(height: 16),
                                      Text(
                                        l.studyEmptyTitle,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 16,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        l.studyEmptyBody,
                                        style: const TextStyle(
                                          color: Colors.grey,
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),

                            if (sortedFolders.isNotEmpty) ...[
                              Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 4,
                                  vertical: 8,
                                ),
                                child: Text(
                                  l.studyFolders,
                                  style: TextStyle(
                                    fontWeight: FontWeight.w900,
                                    fontSize: 16,
                                    color: AppTheme.ink(context),
                                    letterSpacing: -0.4,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 8),
                              _buildFoldersGrid(
                                sortedFolders,
                                filteredResources,
                                tests,
                              ),
                              const SizedBox(height: 24),
                            ],

                            if (rows.isNotEmpty) ...[
                              if (hasBoth)
                                _buildKindTabs(
                                  notes: notes.length,
                                  tests: rows.length - notes.length,
                                )
                              else
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 4,
                                    vertical: 8,
                                  ),
                                  child: Text(
                                    notes.isEmpty
                                        ? l.studyTestsTab
                                        : l.studyNotesTab,
                                    style: TextStyle(
                                      fontWeight: FontWeight.w900,
                                      fontSize: 16,
                                      color: AppTheme.ink(context),
                                      letterSpacing: -0.4,
                                    ),
                                  ),
                                ),
                              const SizedBox(height: 8),
                              _buildFilesList(shown),
                            ],

                            const SizedBox(height: 100),
                          ],
                        );
                      },
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// "Notes" and "Tests" switch of an open folder.
  Widget _buildKindTabs({required int notes, required int tests}) {
    final l = AppLocalizations.of(context)!;
    Widget tab(String label, bool isTests) {
      final chosen = _testsTab == isTests;
      return Expanded(
        child: Semantics(
          button: true,
          selected: chosen,
          child: Material(
            color: chosen ? AppTheme.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () => setState(() => _testsTab = isTests),
              child: Container(
                constraints: const BoxConstraints(minHeight: 44),
                alignment: Alignment.center,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: chosen ? Colors.white : AppTheme.inkSoft(context),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line(context)),
      ),
      child: Row(
        children: [
          tab(l.studyTabCount(l.studyNotesTab, notes), false),
          const SizedBox(width: 4),
          tab(l.studyTabCount(l.studyTestsTab, tests), true),
        ],
      ),
    );
  }

  Widget _buildStateMessage({
    required IconData icon,
    required String title,
    required String message,
    required String actionLabel,
    required VoidCallback onAction,
  }) {
    return Padding(
      padding: const EdgeInsets.only(top: 60, bottom: 40),
      child: Center(
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppTheme.primary.withValues(alpha: 0.08),
                shape: BoxShape.circle,
              ),
              child: PhosphorIcon(icon, size: 40, color: AppTheme.primary),
            ),
            const SizedBox(height: 16),
            Text(
              title,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 16,
                color: AppTheme.ink(context),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Color(0xFF64748B), fontSize: 13),
            ),
            const SizedBox(height: 16),
            FilledButton(onPressed: onAction, child: Text(actionLabel)),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            if (Navigator.canPop(context)) ...[
              const BackButton(),
              const SizedBox(width: 4),
            ],
            Text(
              'Study Materials',
              style: Theme.of(context).appBarTheme.titleTextStyle,
            ),
          ],
        ),
        const SizedBox(height: 4),
        const Text(
          'Access class notes, past papers, and video lectures',
          style: TextStyle(
            color: Color(0xFF6B7280),
            fontSize: 13,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _buildBatchSelector(ResourcesState state) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(left: 4, bottom: 10),
          child: Text(
            'SELECT COURSE / BATCH',
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w900,
              color: Color(0xFF94A3B8),
              letterSpacing: 1.1,
            ),
          ),
        ),
        SingleChildScrollView(
          key: const PageStorageKey('study-courses'),
          scrollDirection: Axis.horizontal,
          physics: const BouncingScrollPhysics(),
          child: Row(
            children: [
              // The shared shelf, when it has something or is all there is.
              if (state.myBatches.isEmpty ||
                  state.resources.any((r) => r.isShared)) ...[
                _buildCourseCard(
                  title: AppLocalizations.of(context)!.studyShared,
                  subtitle: AppLocalizations.of(context)!.studySharedHint,
                  icon: PhosphorIcons.globeSimple,
                  isSelected: state.selectedSection == 'global',
                  onTap: () {
                    context.read<ResourcesCubit>().setSelectedSection('global');
                    setState(() => _currentPath = '/');
                  },
                ),
                const SizedBox(width: 12),
              ],
              // Enrolled Student Batches Cards
              ...state.myBatches.map((batch) {
                final isSelected = state.selectedSection == batch.id;
                final batchTitle =
                    '${batch.name} ${batch.section != null && batch.section!.isNotEmpty ? '(${batch.section})' : ''}'
                        .trim();
                final subtitle =
                    batch.courseName != null && batch.courseName!.isNotEmpty
                    ? batch.courseName!
                    : 'Enrolled Batch';

                return Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: _buildCourseCard(
                    title: batchTitle,
                    subtitle: subtitle,
                    icon: PhosphorIcons.chalkboardTeacher,
                    isSelected: isSelected,
                    onTap: () {
                      context.read<ResourcesCubit>().setSelectedSection(
                        batch.id,
                      );
                      setState(() => _currentPath = '/');
                    },
                  ),
                );
              }),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildCourseCard({
    required String title,
    required String subtitle,
    required IconData icon,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          width: 125,
          height: 125,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: isSelected ? AppTheme.primary : AppTheme.card(context),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: isSelected ? AppTheme.primary : AppTheme.line(context),
              width: isSelected ? 1.5 : 1,
            ),
            boxShadow: isSelected
                ? [
                    BoxShadow(
                      color: AppTheme.primary.withValues(alpha: 0.3),
                      blurRadius: 14,
                      offset: const Offset(0, 5),
                    ),
                  ]
                : [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.03),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: isSelected
                          ? Colors.white.withValues(alpha: 0.2)
                          : AppTheme.primary.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: PhosphorIcon(
                      icon,
                      size: 20,
                      color: isSelected ? Colors.white : AppTheme.primary,
                    ),
                  ),
                  if (isSelected)
                    const PhosphorIcon(
                      PhosphorIcons.checkCircleFill,
                      size: 18,
                      color: Colors.white,
                    ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: isSelected ? Colors.white : AppTheme.ink(context),
                      height: 1.2,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: TextStyle(
                      fontSize: 9.5,
                      fontWeight: FontWeight.w500,
                      color: isSelected
                          ? Colors.white70
                          : const Color(0xFF64748B),
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBreadcrumbs(List<String> pathParts) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line(context)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: [
            GestureDetector(
              onTap: () => _handleBreadcrumbClick(-1, pathParts),
              child: Row(
                children: [
                  PhosphorIcon(
                    PhosphorIcons.folderOpen,
                    size: 16,
                    color: pathParts.isEmpty
                        ? AppTheme.primary
                        : const Color(0xFF6B7280),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Root',
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                      color: pathParts.isEmpty
                          ? AppTheme.primary
                          : const Color(0xFF6B7280),
                    ),
                  ),
                ],
              ),
            ),
            ...pathParts.asMap().entries.map((entry) {
              final index = entry.key;
              final part = entry.value;
              final isLast = index == pathParts.length - 1;
              return Row(
                children: [
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 6),
                    child: PhosphorIcon(
                      PhosphorIcons.caretRight,
                      size: 12,
                      color: Colors.grey,
                    ),
                  ),
                  GestureDetector(
                    onTap: () => _handleBreadcrumbClick(index, pathParts),
                    child: Text(
                      part,
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                        color: isLast
                            ? AppTheme.primary
                            : const Color(0xFF6B7280),
                      ),
                    ),
                  ),
                ],
              );
            }),
          ],
        ),
      ),
    );
  }

  Color _getRandomFolderColor(String folderName, int index) {
    final List<Color> vibrantColors = [
      const Color(0xFF2563EB), // Royal Blue
      const Color(0xFF059669), // Emerald
      const Color(0xFF7C3AED), // Violet
      const Color(0xFFEA580C), // Orange
      const Color(0xFF0284C7), // Sky Blue
      const Color(0xFF0D9488), // Teal
      const Color(0xFF9333EA), // Purple
      const Color(0xFFD97706), // Amber
      const Color(0xFF4F46E5), // Indigo
      const Color(0xFFDB2777), // Pink
      const Color(0xFF16A34A), // Green
    ];
    final hash = folderName.hashCode.abs();
    return vibrantColors[(hash + index) % vibrantColors.length];
  }

  Widget _buildFoldersGrid(
    List<String> sortedFolders,
    List<Resource> allResources,
    List<StudyTest> tests,
  ) {
    final l = AppLocalizations.of(context)!;
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 1.25,
        crossAxisSpacing: 14,
        mainAxisSpacing: 14,
      ),
      itemCount: sortedFolders.length,
      itemBuilder: (context, index) {
        final folder = sortedFolders[index];
        final folderColor = _getRandomFolderColor(folder, index);

        final normalizedCurrentPath = _currentPath.endsWith('/')
            ? _currentPath
            : '$_currentPath/';
        final folderFullPath = '$normalizedCurrentPath$folder/';
        final testCount = tests
            .where((t) => t.folderPath.startsWith(folderFullPath))
            .length;
        final fileCount = allResources.where((r) {
          // Folder records are containers, not items.
          if (r.type.toUpperCase() == 'FOLDER') return false;
          final resPath = r.folderPath.endsWith('/')
              ? r.folderPath
              : '${r.folderPath}/';
          return resPath.startsWith(folderFullPath);
        }).length;

        return Material(
          color: AppTheme.card(context),
          borderRadius: BorderRadius.circular(22),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: () => _handleNavigate(folder),
            borderRadius: BorderRadius.circular(22),
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22),
                border: Border.all(color: AppTheme.line(context)),
                boxShadow: [
                  BoxShadow(
                    color: folderColor.withValues(alpha: 0.08),
                    blurRadius: 18,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(9),
                        decoration: BoxDecoration(
                          color: folderColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: PhosphorIcon(
                          PhosphorIcons.folderNotchOpenFill,
                          color: folderColor,
                          size: 24,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: folderColor.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          l.studyItemCount(fileCount + testCount),
                          style: TextStyle(
                            color: folderColor,
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          folder,
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 14,
                            color: AppTheme.ink(context),
                            letterSpacing: -0.3,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: AppTheme.soft(context),
                          shape: BoxShape.circle,
                        ),
                        child: const PhosphorIcon(
                          PhosphorIcons.caretRight,
                          color: Color(0xFF64748B),
                          size: 14,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  /// Chapter by chapter, the notes before the test; items without a chapter
  /// position stay last, in the server's order.
  List<_Item> _byChapter(List<_Item> items) {
    final chaptered = items.where((i) => i.order != null).toList();
    final orders = {for (final i in chaptered) i.order!}.toList()..sort();
    return [
      for (final order in orders) ...chaptered.where((i) => i.order == order),
      ...items.where((i) => i.order == null),
    ];
  }

  Future<void> _openTest(StudyTest test) async {
    if (!test.isDone && !test.canPlay) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.revisionNotOpen)),
      );
      return;
    }
    await Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => test.isDone
            ? ParentExamAnalysisScreen(examId: test.exam.id)
            : ExamPlayerScreen(exam: test.exam),
      ),
    );
    // Shows the score of a test that was just taken.
    if (!test.isDone && mounted) await _loadData();
  }

  Widget _buildFilesList(List<_Item> items) {
    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final l = AppLocalizations.of(context)!;
        final test = items[index].test;
        if (test != null) {
          final (:name, :series) = splitTitle(test.exam.title);
          final exam = test.exam;
          return _buildRow(
            icon: PhosphorIcons.clipboardTextBold,
            color: AppTheme.brandInk(context),
            title: name,
            subtitle: [
              l.revisionTest,
              ?series,
              l.revisionTestMeta(
                exam.totalQuestions ?? 0,
                exam.totalMarks.toString(),
                exam.durationMinutes,
              ),
            ].join(' · '),
            score: test.isDone && exam.score != null
                ? l.revisionScore(
                    exam.score.toString(),
                    exam.totalMarks.toString(),
                  )
                : null,
            onTap: () => _openTest(test),
          );
        }
        final resource = items[index].file!;
        final isVideo = resource.type == 'VIDEO';
        final isNote =
            resource.type == 'NOTES' || resource.type == 'PAST_PAPER';

        final color = isVideo
            ? AppTheme.primary
            : (isNote ? AppTheme.error : AppTheme.brandInk(context));
        final icon = isVideo
            ? PhosphorIcons.playCircleFill
            : (isNote ? PhosphorIcons.filePdf : PhosphorIcons.link);

        final chapter = resource.order == null
            ? null
            : splitTitle(resource.title);
        return _buildRow(
          icon: icon,
          color: color,
          title: chapter?.name ?? resource.title,
          subtitle: chapter != null
              ? [l.revisionNotes, ?chapter.series].join(' · ')
              : resource.description?.isNotEmpty == true
              ? resource.description!
              : resource.type,
          onTap: () {
            if (resource.fileUrl.isEmpty) return;
            Navigator.push(
              context,
              MaterialPageRoute<void>(
                builder: (context) => ResourceViewerScreen(
                  url: resource.fileUrl,
                  title: resource.title,
                  type: resource.type,
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildRow({
    required IconData icon,
    required Color color,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
    String? score,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: AppTheme.card(context),
        borderRadius: BorderRadius.circular(20),
        clipBehavior: Clip.antiAlias,
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppTheme.soft(context)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: ListTile(
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 6,
            ),
            leading: Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(14),
              ),
              child: PhosphorIcon(icon, color: color, size: 22),
            ),
            title: Text(
              title,
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 14,
                color: AppTheme.ink(context),
                letterSpacing: -0.2,
              ),
            ),
            subtitle: Padding(
              padding: const EdgeInsets.only(top: 4.0),
              child: Text(
                subtitle,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  color: Color(0xFF6B7280),
                  fontSize: 11,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            trailing: score != null
                ? Text(
                    score,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.brandInk(context),
                    ),
                  )
                : const PhosphorIcon(
                    PhosphorIcons.caretRight,
                    color: Colors.grey,
                    size: 16,
                  ),
            onTap: onTap,
          ),
        ),
      ),
    );
  }
}
