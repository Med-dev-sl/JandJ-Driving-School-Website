import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../screens/certificate_screen.dart';
import '../screens/dashboard_home_screen.dart';
import '../screens/my_courses_screen.dart';
import '../screens/my_schedules_screen.dart';
import '../screens/profile_screen.dart';
import '../services/lesson_reminder_service.dart';
import '../services/portal_api_client.dart';
import 'curved_navigation_bar.dart';

class StudentDashboardWidget extends StatefulWidget {
  const StudentDashboardWidget({
    super.key,
    required this.session,
    required this.apiClient,
    required this.onLogout,
    this.reminderService,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final VoidCallback onLogout;
  final LessonReminderService? reminderService;

  @override
  State<StudentDashboardWidget> createState() => _StudentDashboardWidgetState();
}

class _StudentDashboardWidgetState extends State<StudentDashboardWidget>
    with WidgetsBindingObserver {
  static const List<CurvedNavItem> _navItems = [
    CurvedNavItem(
      icon: Icons.space_dashboard_outlined,
      activeIcon: Icons.space_dashboard,
      label: 'Dashboard',
    ),
    CurvedNavItem(
      icon: Icons.event_outlined,
      activeIcon: Icons.event,
      label: 'My Schedules',
    ),
    CurvedNavItem(
      icon: Icons.menu_book_outlined,
      activeIcon: Icons.menu_book,
      label: 'My Courses',
    ),
    CurvedNavItem(
      icon: Icons.workspace_premium_outlined,
      activeIcon: Icons.workspace_premium,
      label: 'Certificate',
    ),
    CurvedNavItem(
      icon: Icons.person_outline,
      activeIcon: Icons.person,
      label: 'Profile',
    ),
  ];

  int _currentIndex = 0;
  late final LessonReminderService _reminderService;
  late final Future<bool> _reminderInitialization;
  Timer? _foregroundRefresh;
  Timer? _alertRefresh;
  List<PortalLesson> _lessons = const [];
  String? _reminderError;
  bool? _notificationsAllowed;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _reminderService = widget.reminderService ?? LessonReminderService();
    _reminderInitialization = _reminderService.initialize();
    _initializeReminders();
    _foregroundRefresh = Timer.periodic(
      const Duration(minutes: 15),
      (_) => _refreshSchedules(),
    );
    _alertRefresh = Timer.periodic(const Duration(minutes: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  Future<void> _initializeReminders() async {
    try {
      final notificationsAllowed = await _reminderInitialization;
      if (mounted) {
        setState(() => _notificationsAllowed = notificationsAllowed);
      }
    } catch (error) {
      _showReminderError(error);
    }
  }

  Future<void> _onSchedulesLoaded(List<PortalLesson> lessons) async {
    _lessons = lessons;
    try {
      await _reminderInitialization;
      await _reminderService.reconcile(lessons);
      if (mounted && _reminderError != null) {
        setState(() => _reminderError = null);
      }
    } catch (error) {
      _showReminderError(error);
    }
    if (mounted) setState(() {});
  }

  void _showReminderError(Object error) {
    if (!mounted) return;
    setState(() {
      _reminderError =
          'Phone reminders could not be updated. In-app alerts are still available. ($error)';
    });
  }

  Future<void> _refreshSchedules() async {
    try {
      final lessons = await widget.apiClient.fetchSchedules(
        widget.session.token,
      );
      await _onSchedulesLoaded(lessons);
    } catch (error) {
      if (mounted) {
        setState(() {
          _reminderError =
              'Could not refresh lesson schedules. Existing reminders are unchanged. ($error)';
        });
      }
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _refreshSchedules();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _foregroundRefresh?.cancel();
    _alertRefresh?.cancel();
    super.dispose();
  }

  List<Widget> _buildScreens() {
    return [
      DashboardHomeScreen(
        session: widget.session,
        apiClient: widget.apiClient,
        onSchedulesLoaded: _onSchedulesLoaded,
        onOpenSchedules: () => _selectTab(1),
        onOpenCourses: () => _selectTab(2),
        onOpenCertificate: () => _selectTab(3),
      ),
      MySchedulesScreen(
        session: widget.session,
        apiClient: widget.apiClient,
        onSchedulesLoaded: _onSchedulesLoaded,
        isActive: _currentIndex == 1,
      ),
      MyCoursesScreen(
        session: widget.session,
        apiClient: widget.apiClient,
        isActive: _currentIndex == 2,
      ),
      CertificateScreen(
        session: widget.session,
        apiClient: widget.apiClient,
        isActive: _currentIndex == 3,
      ),
      ProfileScreen(
        session: widget.session,
        isActive: _currentIndex == 4,
      ),
    ];
  }

  void _selectTab(int index) {
    if (index == _currentIndex) return;
    setState(() => _currentIndex = index);
  }

  @override
  Widget build(BuildContext context) {
    final topInset = MediaQuery.paddingOf(context).top;
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      appBar: PreferredSize(
        preferredSize: Size.fromHeight(
          _DashboardHeader.contentHeight + topInset,
        ),
        child: _DashboardHeader(
          session: widget.session,
          onLogout: widget.onLogout,
        ),
      ),
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            if (_reminderError != null) _ReminderErrorBanner(_reminderError!),
            if (_notificationsAllowed == false)
              const _ReminderErrorBanner(
                'Phone notifications are disabled. In-app lesson alerts remain available.',
              ),
            ..._reminderService
                .lessonsNeedingInAppAlert(_lessons)
                .map((lesson) => _LessonReminderBanner(lesson: lesson)),
            Expanded(
              child: IndexedStack(
                index: _currentIndex,
                children: _buildScreens(),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CurvedNavigationBar(
            items: _navItems,
            currentIndex: _currentIndex,
            onTap: _selectTab,
          ),
          if (bottomInset > 0)
            Container(height: bottomInset, color: const Color(0xFF0F1115)),
        ],
      ),
    );
  }
}

class _LessonReminderBanner extends StatelessWidget {
  const _LessonReminderBanner({required this.lesson});

  final PortalLesson lesson;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
      color: const Color(0xFFFFF1E6),
      child: Row(
        children: [
          const Icon(Icons.notifications_active, color: Color(0xFF964905)),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              '${lesson.title} starts in less than one hour (${lesson.startTime}).',
              style: const TextStyle(
                color: Color(0xFF60320D),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ReminderErrorBanner extends StatelessWidget {
  const _ReminderErrorBanner(this.message);

  final String message;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFFEF3F2),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        child: Text(
          message,
          style: const TextStyle(color: Color(0xFFB42318), fontSize: 12),
        ),
      ),
    );
  }
}

class _DashboardHeader extends StatelessWidget {
  const _DashboardHeader({required this.session, required this.onLogout});

  final PortalSession session;
  final VoidCallback onLogout;

  static const double contentHeight = 104;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFF181A1F),
      child: Container(
        decoration: const BoxDecoration(
          border: Border(
            bottom: BorderSide(color: Color(0xFFF99652), width: 1.5),
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: SizedBox(
            height: contentHeight,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 8, 8),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 24,
                    backgroundColor: const Color(0xFFF99652),
                    backgroundImage: session.photo == null
                        ? null
                        : NetworkImage(session.photo!),
                    child: session.photo == null
                        ? Text(
                            session.displayName.isEmpty
                                ? 'S'
                                : session.displayName[0].toUpperCase(),
                            style: const TextStyle(
                              color: Color(0xFF181A1F),
                              fontFamily: 'Montserrat',
                              fontWeight: FontWeight.w700,
                              fontSize: 18,
                            ),
                          )
                        : null,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Welcome, ${session.displayName}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: PortalTypography.heading.copyWith(
                            color: Colors.white,
                            fontSize: 18,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Row(
                          children: [
                            const Icon(
                              Icons.person_outline,
                              size: 14,
                              color: Color(0xFFD0D5DD),
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                session.username,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontFamily: 'Inter',
                                  fontSize: 12,
                                  color: Color(0xFFD0D5DD),
                                ),
                              ),
                            ),
                          ],
                        ),
                        if (session.email.isNotEmpty)
                          Row(
                            children: [
                              const Icon(
                                Icons.email_outlined,
                                size: 14,
                                color: Color(0xFFD0D5DD),
                              ),
                              const SizedBox(width: 4),
                              Expanded(
                                child: Text(
                                  session.email,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontFamily: 'Inter',
                                    fontSize: 12,
                                    color: Color(0xFFD0D5DD),
                                  ),
                                ),
                              ),
                            ],
                          ),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Log out',
                    onPressed: onLogout,
                    icon: const Icon(Icons.logout, color: Colors.white),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
