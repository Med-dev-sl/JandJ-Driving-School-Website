import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';

import 'package:jandj_student_portal/main.dart';
import 'package:jandj_student_portal/screens/certificate_screen.dart';
import 'package:jandj_student_portal/screens/my_courses_screen.dart';
import 'package:jandj_student_portal/screens/my_schedules_screen.dart';
import 'package:jandj_student_portal/screens/profile_screen.dart';
import 'package:jandj_student_portal/services/portal_api_client.dart';
import 'package:jandj_student_portal/widgets/login_widget.dart';
import 'package:jandj_student_portal/widgets/student_dashboard_widget.dart';

http.Response _jsonResponse(Map<String, Object?> body, {int status = 200}) {
  return http.Response(
    jsonEncode(body),
    status,
    headers: const {'content-type': 'application/json'},
  );
}

void main() {
  testWidgets('Login widget validates required credentials', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: LoginWidget(onLogin: _unusedLogin)),
      ),
    );

    await tester.tap(find.text('Login'));
    await tester.pump();

    expect(find.text('Enter your username or email'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
  });

  testWidgets('approved student login opens the reusable dashboard', (
    tester,
  ) async {
    final requests = <http.Request>[];
    final client = PortalApiClient(
      client: MockClient((request) async {
        requests.add(request);
        if (request.url.path.endsWith('/portal/login/')) {
          return _jsonResponse({
            'ok': true,
            'username': 'jane.student',
            'email': 'jane@example.com',
            'token': 'server-issued-token',
            'photo': null,
            'application': {
              'application_number': 'JJ-2026-001',
              'status': 'approved',
              'training_type': 'Beginner Driving',
              'training_duration': '8 weeks',
              'applicant': 'Doe, Jane',
            },
          });
        }
        if (request.url.path.endsWith('/portal/schedules/')) {
          return _jsonResponse({
            'ok': true,
            'items': [
              {
                'title': 'Road Skills',
                'date': '2026-12-30',
                'start_time': '09:00:00',
                'status': 'scheduled',
                'status_label': 'Scheduled',
                'course': 'Beginner Driving',
                'instructor': 'A. Instructor',
                'is_upcoming': true,
              },
              {
                'title': 'Vehicle Basics',
                'date': '2026-12-20',
                'start_time': '10:00:00',
                'status': 'completed',
                'status_label': 'Completed',
                'course': 'Beginner Driving',
                'instructor': 'A. Instructor',
                'is_upcoming': false,
              },
            ],
          });
        }
        return _jsonResponse({
          'ok': false,
          'error': 'Unexpected request.',
        }, status: 404);
      }),
    );

    await tester.pumpWidget(JandJPortalApp(apiClient: client));
    await tester.enterText(
      find.byType(TextFormField).first,
      'jane@example.com',
    );
    await tester.enterText(find.byType(TextFormField).last, 'student-password');
    await tester.tap(find.text('Login'));
    await tester.pumpAndSettle();

    expect(find.byType(StudentDashboardWidget), findsOneWidget);
    expect(find.text('Welcome, Doe, Jane'), findsOneWidget);
    expect(find.text('JJ-2026-001'), findsOneWidget);
    expect(find.text('Beginner Driving'), findsOneWidget);
    expect(find.text('Road Skills'), findsOneWidget);
    expect(find.text('2026-12-30 • 09:00'), findsOneWidget);
    for (final label in [
      'Dashboard',
      'My Schedules',
      'My Courses',
      'Certificate',
      'Profile',
    ]) {
      expect(find.text(label), findsWidgets);
    }

    await tester.tap(find.text('My Schedules'));
    await tester.pumpAndSettle();
    expect(find.byType(MySchedulesScreen), findsOneWidget);
    expect(find.text('Your lesson timetable will appear here.'), findsOneWidget);
    expect(find.text('Road Skills'), findsNothing);

    await tester.tap(find.text('My Courses'));
    await tester.pumpAndSettle();
    expect(find.byType(MyCoursesScreen), findsOneWidget);
    expect(find.text('Your enrolled courses will appear here.'), findsOneWidget);

    await tester.tap(find.text('Certificate'));
    await tester.pumpAndSettle();
    expect(find.byType(CertificateScreen), findsOneWidget);
    expect(find.text('Your certificate status will appear here.'), findsOneWidget);

    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.byType(ProfileScreen), findsOneWidget);
    expect(find.text('Your profile details will appear here.'), findsOneWidget);

    await tester.tap(find.text('Dashboard'));
    await tester.pumpAndSettle();
    expect(find.text('Road Skills'), findsOneWidget);

    expect(requests, hasLength(2));
    expect(requests.first.method, 'POST');
    expect(requests.first.url.path, '/api/cms/portal/login/');
    expect(jsonDecode(requests.first.body), {
      'username': 'jane@example.com',
      'password': 'student-password',
    });
    expect(
      requests.last.headers['authorization'],
      'Bearer server-issued-token',
    );

    await tester.tap(find.byTooltip('Log out'));
    await tester.pumpAndSettle();
    expect(find.text('Student Login'), findsOneWidget);
  });

  testWidgets('pending applications are rejected by the backend response', (
    tester,
  ) async {
    final client = PortalApiClient(
      client: MockClient(
        (_) async => _jsonResponse({
          'ok': false,
          'error': 'Application JJ-2026-002 is still pending review. You will be able to login once approved.',
        }, status: 403),
      ),
    );

    await tester.pumpWidget(JandJPortalApp(apiClient: client));
    await tester.enterText(find.byType(TextFormField).first, 'jane');
    await tester.enterText(find.byType(TextFormField).last, 'student-password');
    await tester.tap(find.text('Login'));
    await tester.pumpAndSettle();

    expect(find.byType(StudentDashboardWidget), findsNothing);
    expect(find.textContaining('still pending review'), findsOneWidget);
  });
}

Future<void> _unusedLogin(String usernameOrEmail, String password) async {}
