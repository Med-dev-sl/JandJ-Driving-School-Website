import 'dart:async';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import 'package:jandj_student_portal/services/portal_api_client.dart';

void main() {
  test('login retries while the backend is waking up', () async {
    var attempts = 0;
    final client = PortalApiClient(
      retryDelay: Duration.zero,
      client: MockClient((request) async {
        attempts++;
        if (attempts < 3) {
          return http.Response(
            '<html><title>Render - Application loading</title>'
            'Service waking up</html>',
            503,
            headers: const {'content-type': 'text/html'},
          );
        }
        return http.Response(
          jsonEncode({
            'ok': true,
            'username': 'jane.student',
            'email': 'jane@example.com',
            'token': 'server-issued-token',
            'application': {
              'application_number': 'JJ-2026-001',
              'status': 'approved',
              'training_type': 'Beginner Driving',
              'training_duration': '8 weeks',
              'applicant': 'Doe, Jane',
            },
          }),
          200,
          headers: const {'content-type': 'application/json'},
        );
      }),
    );

    final session = await client.login('jane@example.com', 'secret123');

    expect(attempts, 3);
    expect(session.username, 'jane.student');
    expect(session.token, 'server-issued-token');
    client.close();
  });

  test('login reports a timeout when the portal never responds', () async {
    final client = PortalApiClient(
      requestTimeout: const Duration(milliseconds: 50),
      client: MockClient((_) => Completer<http.Response>().future),
    );

    await expectLater(
      client.login('jane@example.com', 'secret123'),
      throwsA(
        isA<PortalApiException>().having(
          (e) => e.message,
          'message',
          contains('took too long to respond'),
        ),
      ),
    );
    client.close();
  });
}
