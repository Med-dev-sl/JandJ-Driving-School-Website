import 'package:material_ui/material_ui.dart';

import 'services/lesson_reminder_service.dart';
import 'services/portal_api_client.dart';
import 'widgets/login_widget.dart';
import 'widgets/portal_splash_screen.dart';
import 'widgets/student_dashboard_widget.dart';

void main() {
  runApp(const JandJPortalApp());
}

class JandJPortalApp extends StatefulWidget {
  const JandJPortalApp({super.key, this.apiClient, this.reminderService});

  final PortalApiClient? apiClient;
  final LessonReminderService? reminderService;

  @override
  State<JandJPortalApp> createState() => _JandJPortalAppState();
}

class _JandJPortalAppState extends State<JandJPortalApp> {
  PortalApiClient? _ownedApiClient;

  PortalApiClient get _apiClient =>
      widget.apiClient ?? (_ownedApiClient ??= PortalApiClient());

  @override
  void dispose() {
    _ownedApiClient?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'J&J Student Portal',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFF99652)),
        scaffoldBackgroundColor: const Color(0xFFF8F9FB),
        fontFamily: 'Inter',
      ),
      home: PortalSplashScreen(
        nextScreenBuilder: (_) => LoginScreen(
          apiClient: _apiClient,
          reminderService: widget.reminderService,
        ),
      ),
    );
  }
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.apiClient, this.reminderService});

  final PortalApiClient apiClient;
  final LessonReminderService? reminderService;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  Future<void> _login(String usernameOrEmail, String password) async {
    final session = await widget.apiClient.login(usernameOrEmail, password);
    if (!mounted) return;
    final navigator = Navigator.of(context);
    final apiClient = widget.apiClient;
    await navigator.pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => StudentDashboardWidget(
          session: session,
          apiClient: apiClient,
          reminderService: widget.reminderService,
          onLogout: () {
            navigator.pushAndRemoveUntil(
              MaterialPageRoute<void>(
                builder: (_) => LoginScreen(
                  apiClient: apiClient,
                  reminderService: widget.reminderService,
                ),
              ),
              (_) => false,
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFFFEFE4), Color(0xFFF8F9FB), Color(0xFFF8F9FB)],
            stops: [0, 0.45, 1],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: LoginWidget(onLogin: _login),
            ),
          ),
        ),
      ),
    );
  }
}
