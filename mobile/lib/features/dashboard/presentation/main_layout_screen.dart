import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:lms/core/services/deep_link_service.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_screenutil_plus/flutter_screenutil_plus.dart';
import 'package:lms/core/services/student_data_refresh.dart';
import 'package:lms/core/theme/app_theme.dart';
import 'package:lms/features/authentication/presentation/bloc/auth_bloc.dart';
import 'package:lms/features/dashboard/presentation/student_dashboard_screen.dart';
import 'package:lms/features/exams/presentation/screens/student_exams_screen.dart';
import 'package:lms/features/student/presentation/screens/student_results_screen.dart';
import 'package:lms/routes/app_router.dart';

// Import missing screens (we will create placeholders if they don't exist yet)
import 'package:lms/features/resources/presentation/cubit/resources_cubit.dart';
import 'package:lms/features/resources/presentation/screens/resources_screen.dart';
import 'package:lms/features/profile/presentation/screens/profile_screen.dart';
import 'package:lms/features/student/presentation/screens/student_schedule_screen.dart';
import 'package:lms/features/academics/presentation/screens/academics_screen.dart';
import 'package:lms/features/chat/presentation/screens/chat_rooms_screen.dart';
import 'package:lms/features/student/presentation/screens/parent_setup_screen.dart';
import 'package:lms/features/extras/presentation/screens/fees_screen.dart';
import 'package:lms/features/student/presentation/screens/student_attendance_screen.dart';

// Import Cubits
import 'package:lms/features/dashboard/presentation/cubit/student_dashboard_cubit.dart';
import 'package:lms/features/live_classes/presentation/cubit/live_classes_cubit.dart';
import 'package:lms/features/profile/presentation/cubit/profile_cubit.dart';
import 'package:lms/features/academics/presentation/cubit/academics_cubit.dart';
import 'package:lms/features/exams/presentation/cubit/exams_cubit.dart';
import 'package:lms/features/dashboard/data/repositories/dashboard_repository.dart';
import 'package:lms/features/dashboard/data/models/dashboard_models.dart';
import 'package:lms/features/profile/data/repositories/profile_repository.dart';
import 'package:lms/features/academics/data/repositories/academics_repository.dart';
import 'package:lms/features/exams/data/repositories/exams_repository.dart';

import 'package:phosphoricons_flutter/phosphoricons_flutter.dart';
import 'package:lms/core/services/app_update_service.dart';
import 'package:lms/features/voice_assistant/presentation/voice_assistant_sheet.dart';

class MainLayoutScreen extends StatefulWidget {
  const MainLayoutScreen({super.key});

  @override
  MainLayoutScreenState createState() => MainLayoutScreenState();
}

class MainLayoutScreenState extends State<MainLayoutScreen>
    with RouteAware, WidgetsBindingObserver {
  // Keep the menu implementation available, but do not expose it in the app yet.
  static const bool _showSideMenu = false;
  int _selectedIndex = 0;
  final GlobalKey<ScaffoldState> _scaffoldKey = GlobalKey<ScaffoldState>();
  // Cubits are created inside build() (below this State's context), so keep
  // handles to refresh Home when its tab is tapped.

  // Tabs are built the first time they are opened (not all 12 at start-up,
  // which fired every screen's API calls at once) and then kept alive.
  final Set<int> _builtTabs = {0};

  // Owned here (not created inline in build) so the layout can refresh them
  // when the student returns from a test or re-opens Home (QA 2.3).
  late final StudentDashboardCubit _dashboardCubit;
  late final ExamsCubit _examsCubit;
  DateTime _lastRefresh = DateTime.now();
  PageRoute<dynamic>? _subscribedRoute;

  String get _token =>
      context.read<AuthBloc>().state.session?.accessToken ?? '';

  @override
  void initState() {
    super.initState();
    _dashboardCubit = StudentDashboardCubit(
      dashboardRepository: context.read<DashboardRepository>(),
    )..loadDashboard(_token);
    _examsCubit = ExamsCubit(examsRepository: context.read<ExamsRepository>())
      ..loadStudentExams(_token);
    context.read<LiveClassesCubit>().fetchLiveClasses(_token);
    WidgetsBinding.instance.addObserver(this);
    // Signed in and on the student home: open any course link that is waiting.
    DeepLinkService.markReady();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        AppUpdateService.checkAppUpdate(context);
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final route = ModalRoute.of(context);
    if (route is PageRoute<dynamic> && route != _subscribedRoute) {
      if (_subscribedRoute != null) appRouteObserver.unsubscribe(this);
      _subscribedRoute = route;
      appRouteObserver.subscribe(this, route);
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    appRouteObserver.unsubscribe(this);
    _dashboardCubit.close();
    _examsCubit.close();
    super.dispose();
  }

  // Back in the app (e.g. a test auto-submitted while it was in the
  // background): refresh, throttled.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Only when the tabs are on screen: not under a running test (the
    // camera permission dialog also "resumes" the app).
    if (state == AppLifecycleState.resumed &&
        (ModalRoute.of(context)?.isCurrent ?? false)) {
      _refreshStudentData(force: false);
    }
  }

  // A screen pushed on top (exam player, analysis, course page, ...) closed.
  @override
  void didPopNext() => _refreshStudentData();

  /// Reloads Home counts, the exam list and Progress without spinners.
  void _refreshStudentData({bool force = true}) {
    final now = DateTime.now();
    final minGap = force
        ? const Duration(seconds: 2)
        : const Duration(seconds: 20);
    if (now.difference(_lastRefresh) < minGap) return;
    _lastRefresh = now;
    final token = _token;
    if (token.isEmpty) return;
    _dashboardCubit.loadDashboard(token, silent: true);
    _examsCubit.loadStudentExams(token);
    studentDataRefreshTick.value++;
  }

  void setSelectedIndex(int index) => _onItemTapped(index);

  /// Opens a bought course in the Study tab. False when the student's plan has
  /// no Study tab.
  bool openStudyCourse(String batchId) {
    if (!_isTabVisible(_studyTabIndex)) return false;
    context.read<ResourcesCubit>().setSelectedSection(batchId);
    _studyKey.currentState?.goToTop();
    _onItemTapped(_studyTabIndex);
    return true;
  }

  final _studyKey = GlobalKey<ResourcesScreenState>();

  late final List<Widget> _screens = [
    const StudentDashboardScreen(),
    const StudentExamsScreen(),
    ResourcesScreen(key: _studyKey),
    const StudentResultsScreen(),
    const ProfileScreen(),
    const StudentScheduleScreen(),
    const AcademicsScreen(),
    const StudentResultsScreen(),
    const ChatRoomsScreen(),
    const ParentSetupScreen(),
    const FeesScreen(),
    const StudentAttendanceScreen(),
  ];

  final List<Map<String, dynamic>> _navItems = [
    {
      'title': 'Home',
      'icon': PhosphorIcons.house,
      'activeIcon': PhosphorIcons.houseFill,
    },
    {
      'title': 'Practice',
      'icon': PhosphorIcons.target,
      'activeIcon': PhosphorIcons.targetFill,
    },
    {
      'title': 'Study',
      'icon': PhosphorIcons.bookOpen,
      'activeIcon': PhosphorIcons.bookOpenFill,
    },
    {
      'title': 'Progress',
      'icon': PhosphorIcons.chartBar,
      'activeIcon': PhosphorIcons.chartBarFill,
    },
    {
      'title': 'Profile',
      'icon': PhosphorIcons.user,
      'activeIcon': PhosphorIcons.userFill,
    },
  ];

  final List<Map<String, dynamic>> _drawerItems = [
    {'title': 'My Schedule', 'icon': Icons.calendar_month_rounded, 'index': 5},
    {'title': 'Homework', 'icon': Icons.assignment_rounded, 'index': 6},
    {'title': 'Results', 'icon': Icons.grade_rounded, 'index': 7},
    {
      'title': 'Messages',
      'icon': Icons.chat_bubble_outline_rounded,
      'index': 8,
    },
    {
      'title': 'Parent Setup',
      'icon': Icons.family_restroom_rounded,
      'index': 9,
    },
    {
      'title': 'Transactions & Fees',
      'icon': Icons.receipt_long_rounded,
      'index': 10,
    },
    {'title': 'Attendance', 'icon': Icons.calendar_today_rounded, 'index': 11},
  ];

  /// Index of the Study tab in [_screens]/[_navItems]. Indices stay fixed
  /// (other code navigates by number), so a hidden tab is only left out of
  /// the bar, never removed from the lists.
  static const int _studyTabIndex = 2;

  /// Study is hidden for students whose plan has neither notes nor tests
  /// (`GET /users/me/access`). Unknown access counts as allowed.
  bool _isTabVisible(int index, [StudentAccess? access]) {
    final a = access ?? _dashboardCubit.state.access;
    if (index == _studyTabIndex && !a.studyMaterials && !a.testSeries)
      return false;
    return true;
  }

  void _onItemTapped(int index) {
    // Voice commands can still ask for a hidden tab; stay where we are.
    if (!_isTabVisible(index)) return;
    // Opening Home / Practice / Progress shows fresh numbers (throttled).
    if (index == 0 || index == 1 || index == 3) {
      _refreshStudentData(force: false);
    }
    setState(() {
      _selectedIndex = index;
      _builtTabs.add(index);
    });
    if (_scaffoldKey.currentState?.isDrawerOpen ?? false) {
      Navigator.pop(context);
    }
  }

  void _openVoiceAssistant() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: false,
      builder: (_) => VoiceAssistantSheet(onNavigate: _onItemTapped),
    );
  }

  @override
  Widget build(BuildContext context) {
    final token = context.read<AuthBloc>().state.session?.accessToken ?? '';
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;

        // Inside a Study folder, Back goes up one folder first.
        if (_selectedIndex == _studyTabIndex &&
            (_studyKey.currentState?.goUp() ?? false)) {
          return;
        }

        if (_selectedIndex != 0) {
          _onItemTapped(0);
          return;
        }

        final shouldExit = await _showExitConfirmationDialog(context);
        if (shouldExit && context.mounted) {
          SystemNavigator.pop();
        }
      },
      child: MultiBlocProvider(
        providers: [
          BlocProvider.value(value: _dashboardCubit),
          BlocProvider(
            create: (_) => ProfileCubit(
              profileRepository: context.read<ProfileRepository>(),
            )..loadProfile(token),
          ),
          BlocProvider(
            create: (_) => AcademicsCubit(
              academicsRepository: context.read<AcademicsRepository>(),
            )..loadTasks(token),
          ),
          BlocProvider.value(value: _examsCubit),
          BlocProvider.value(
            // Fetched once in initState; doing it here re-fetched on
            // every rebuild (each tab switch).
            value: context.read<LiveClassesCubit>(),
          ),
        ],
        child: Scaffold(
          key: _scaffoldKey,
          appBar:
              null, // Let individual screens show their custom headers to avoid double app bar
          drawer: _showSideMenu ? _buildDrawer() : null,
          body: SafeArea(
            bottom: false,
            child: IndexedStack(
              index: _selectedIndex,
              children: [
                for (var i = 0; i < _screens.length; i++)
                  _builtTabs.contains(i)
                      ? _screens[i]
                      : const SizedBox.shrink(),
              ],
            ),
          ),
          // The voice-assistant mic sits beside the bottom bar instead of
          // floating over the page, so it never covers cards or buttons
          // (QA 2.2: it sat on "Ask Doubt", "Analysis" and course prices).
          bottomNavigationBar: Padding(
            padding: EdgeInsets.fromLTRB(16.w, 0, 12.w, 16.h),
            child: Row(
              children: [
                Expanded(child: _buildBottomBar(isDark)),
                SizedBox(width: 8.w),
                _buildVoiceButton(),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildVoiceButton() {
    return Tooltip(
      message: 'Open voice assistant',
      child: Material(
        color: AppTheme.primary,
        shape: const CircleBorder(),
        elevation: 3,
        shadowColor: AppTheme.primary.withValues(alpha: 0.4),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: _openVoiceAssistant,
          child: SizedBox(
            width: 48.h,
            height: 48.h,
            child: Icon(Icons.mic_rounded, color: Colors.white, size: 22.sp),
          ),
        ),
      ),
    );
  }

  Widget _buildBottomBar(bool isDark) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24.r),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.04),
            blurRadius: 20,
            offset: Offset(0, 6.h),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24.r),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
          child: Container(
            height: 64.h,
            decoration: BoxDecoration(
              color: isDark
                  ? AppTheme.darkSurface.withValues(alpha: 0.85)
                  : Colors.white.withValues(alpha: 0.85),
              borderRadius: BorderRadius.circular(24.r),
              border: Border.all(
                color: isDark
                    ? Colors.white.withValues(alpha: 0.05)
                    : const Color(0xFFE5E7EB),
              ),
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24.r),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                child: Container(
                  height: 64.h,
                  decoration: BoxDecoration(
                    color: isDark
                        ? AppTheme.darkSurface.withValues(alpha: 0.85)
                        : Colors.white.withValues(alpha: 0.85),
                    borderRadius: BorderRadius.circular(24.r),
                    border: Border.all(
                      color: isDark
                          ? Colors.white.withValues(alpha: 0.05)
                          : const Color(0xFFE5E7EB),
                    ),
                  ),
                  child:
                      BlocConsumer<
                        StudentDashboardCubit,
                        StudentDashboardState
                      >(
                        listenWhen: (a, b) => a.access != b.access,
                        listener: (context, state) {
                          // Plan changed while on a now-hidden tab: go Home.
                          if (!_isTabVisible(_selectedIndex, state.access)) {
                            setState(() => _selectedIndex = 0);
                          }
                        },
                        buildWhen: (a, b) => a.access != b.access,
                        builder: (context, state) => Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            for (
                              var index = 0;
                              index < _navItems.length;
                              index++
                            )
                              if (_isTabVisible(index, state.access))
                                _buildNavTab(index),
                          ],
                        ),
                      ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildNavTab(int index) {
    final item = _navItems[index];
    final isSelected = _selectedIndex == index;
    return Expanded(
      child: GestureDetector(
        onTap: () => _onItemTapped(index),
        behavior: HitTestBehavior.opaque,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              curve: Curves.easeInOut,
              padding: EdgeInsets.symmetric(horizontal: 12.w, vertical: 6.h),
              decoration: BoxDecoration(
                color: isSelected
                    ? AppTheme.primary.withValues(alpha: 0.08)
                    : Colors.transparent,
                borderRadius: BorderRadius.circular(16.r),
              ),
              child: PhosphorIcon(
                isSelected ? item['activeIcon'] : item['icon'],
                color: isSelected ? AppTheme.primary : const Color(0xFF9CA3AF),
                size: 18.sp,
              ),
            ),
            SizedBox(height: 2.h),
            Text(
              item['title'],
              style: TextStyle(
                fontSize: 8.sp,
                fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                color: isSelected ? AppTheme.primary : const Color(0xFF9CA3AF),
                letterSpacing: -0.2,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDrawer() {
    final user = context.read<AuthBloc>().state.session?.user;

    return Drawer(
      child: Container(
        color: Theme.of(context).scaffoldBackgroundColor,
        child: Column(
          children: [
            DrawerHeader(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [AppTheme.primary, AppTheme.secondary],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: SizedBox(
                width: double.infinity,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    CircleAvatar(
                      radius: 24.r,
                      backgroundColor: Colors.white24,
                      child: Icon(
                        Icons.person,
                        size: 24.sp,
                        color: Colors.white,
                      ),
                    ),
                    SizedBox(height: 10.h),
                    Text(
                      user?.name ?? 'Student Name',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16.sp,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      user?.email ?? 'student@example.com',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.8),
                        fontSize: 12.sp,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Expanded(
              child: ListView(
                padding: EdgeInsets.symmetric(vertical: 6.h),
                children: [
                  Padding(
                    padding: EdgeInsets.symmetric(
                      horizontal: 16.w,
                      vertical: 8.h,
                    ),
                    child: Text(
                      'MAIN NAVIGATION',
                      style: TextStyle(
                        fontSize: 10.sp,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey,
                      ),
                    ),
                  ),
                  ..._navItems.asMap().entries.map((entry) {
                    final index = entry.key;
                    final item = entry.value;
                    final isSelected = _selectedIndex == index;
                    return _buildDrawerTile(item, index, isSelected);
                  }),
                  const Divider(),
                  Padding(
                    padding: EdgeInsets.symmetric(
                      horizontal: 16.w,
                      vertical: 8.h,
                    ),
                    child: Text(
                      'MORE SERVICES',
                      style: TextStyle(
                        fontSize: 10.sp,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey,
                      ),
                    ),
                  ),
                  ..._drawerItems.map((item) {
                    final index = item['index'];
                    final isSelected = _selectedIndex == index;
                    return _buildDrawerTile(item, index, isSelected);
                  }),
                ],
              ),
            ),
            const Divider(),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: ListTile(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                leading: const Icon(
                  Icons.logout_rounded,
                  color: AppTheme.error,
                ),
                title: const Text(
                  'Logout',
                  style: TextStyle(
                    color: AppTheme.error,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                onTap: () {
                  context.read<AuthBloc>().add(const AuthLogoutRequested());
                  Navigator.pushNamedAndRemoveUntil(
                    context,
                    AppRoutes.login,
                    (route) => false,
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }

  Widget _buildDrawerTile(
    Map<String, dynamic> item,
    int index,
    bool isSelected,
  ) {
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 10.w, vertical: 2.h),
      child: ListTile(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10.r),
        ),
        selected: isSelected,
        selectedTileColor: AppTheme.primary.withValues(alpha: 0.1),
        leading: Icon(
          item['icon'],
          color: isSelected ? AppTheme.primary : Colors.grey.shade600,
          size: 20.sp,
        ),
        title: Text(
          item['title'],
          style: TextStyle(
            fontSize: 13.sp,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
            color: isSelected
                ? AppTheme.primary
                : Theme.of(context).textTheme.bodyLarge?.color,
          ),
        ),
        onTap: () => _onItemTapped(index),
      ),
    );
  }

  Future<bool> _showExitConfirmationDialog(BuildContext context) async {
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final result = await showDialog<bool>(
      context: context,
      builder: (context) {
        return Dialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20.r),
          ),
          elevation: 16,
          backgroundColor: isDark ? const Color(0xFF1E293B) : Colors.white,
          child: Padding(
            padding: EdgeInsets.all(20.w),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Exit Icon Header
                Container(
                  width: 50.w,
                  height: 50.w,
                  decoration: BoxDecoration(
                    color: isDark
                        ? AppTheme.primary.withValues(alpha: 0.15)
                        : const Color(0xFFEEF2FF),
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: AppTheme.primary.withValues(alpha: 0.2),
                      width: 1.2,
                    ),
                  ),
                  child: PhosphorIcon(
                    PhosphorIcons.signOutBold,
                    size: 22.sp,
                    color: AppTheme.primary,
                  ),
                ),
                SizedBox(height: 14.h),

                // Title
                Text(
                  'Exit The Prepzo?',
                  style: TextStyle(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w800,
                    color: isDark ? Colors.white : const Color(0xFF0F172A),
                  ),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 6.h),

                // Subtitle
                Text(
                  'Are you sure you want to exit the application?',
                  style: TextStyle(
                    fontSize: 12.sp,
                    color: isDark ? Colors.white60 : const Color(0xFF64748B),
                    fontWeight: FontWeight.w500,
                    height: 1.4,
                  ),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 20.h),

                // Actions Row
                Row(
                  children: [
                    Expanded(
                      child: SizedBox(
                        height: 40.h,
                        child: OutlinedButton(
                          onPressed: () => Navigator.of(context).pop(false),
                          style: OutlinedButton.styleFrom(
                            side: BorderSide(
                              color: isDark
                                  ? Colors.white24
                                  : const Color(0xFFE2E8F0),
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10.r),
                            ),
                          ),
                          child: Text(
                            'Cancel',
                            style: TextStyle(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.bold,
                              color: isDark
                                  ? Colors.white70
                                  : const Color(0xFF475569),
                            ),
                          ),
                        ),
                      ),
                    ),
                    SizedBox(width: 10.w),
                    Expanded(
                      child: SizedBox(
                        height: 40.h,
                        child: ElevatedButton(
                          onPressed: () => Navigator.of(context).pop(true),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppTheme.primary,
                            foregroundColor: Colors.white,
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10.r),
                            ),
                          ),
                          child: Text(
                            'Exit',
                            style: TextStyle(
                              fontSize: 12.sp,
                              fontWeight: FontWeight.bold,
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
        );
      },
    );

    return result ?? false;
  }
}
