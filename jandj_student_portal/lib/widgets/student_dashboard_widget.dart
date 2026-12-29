import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../screens/certificate_screen.dart';
import '../screens/dashboard_home_screen.dart';
import '../screens/my_courses_screen.dart';
import '../screens/my_schedules_screen.dart';
import '../screens/profile_screen.dart';
import '../services/portal_api_client.dart';
import 'curved_navigation_bar.dart';

class StudentDashboardWidget extends StatefulWidget {
  const StudentDashboardWidget({
    super.key,
    required this.session,
    required this.apiClient,
    required this.onLogout,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final VoidCallback onLogout;

  @override
  State<StudentDashboardWidget> createState() => _StudentDashboardWidgetState();
}

class _StudentDashboardWidgetState extends State<StudentDashboardWidget> {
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

  late final List<Widget> _screens = [
    DashboardHomeScreen(session: widget.session, apiClient: widget.apiClient),
    const MySchedulesScreen(),
    const MyCoursesScreen(),
    const CertificateScreen(),
    const ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Student Portal', style: PortalTypography.heading),
        actions: [
          IconButton(
            tooltip: 'Log out',
            onPressed: widget.onLogout,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: SafeArea(
        bottom: false,
        child: IndexedStack(index: _currentIndex, children: _screens),
      ),
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CurvedNavigationBar(
            items: _navItems,
            currentIndex: _currentIndex,
            onTap: (index) {
              if (index == _currentIndex) return;
              setState(() => _currentIndex = index);
            },
          ),
          if (bottomInset > 0)
            Container(height: bottomInset, color: const Color(0xFF0F1115)),
        ],
      ),
    );
  }
}
