import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

const portalApiBaseUrl = 'https://jandj-backend-cuue.onrender.com';

class PortalApiClient {
  PortalApiClient({http.Client? client, this.baseUrl = portalApiBaseUrl})
    : _client = client ?? http.Client(),
      _ownsClient = client == null;

  final http.Client _client;
  final bool _ownsClient;
  final String baseUrl;

  Future<PortalSession> login(String usernameOrEmail, String password) async {
    final response = await _request(
      _client.post(
        Uri.parse('$baseUrl/api/cms/portal/login/'),
        headers: const {'Content-Type': 'application/json'},
        body: jsonEncode({
          'username': usernameOrEmail.trim(),
          'password': password,
        }),
      ),
    );
    return PortalSession.fromJson(response);
  }

  Future<List<PortalLesson>> fetchSchedules(String token) async {
    final response = await _request(
      _client.get(
        Uri.parse('$baseUrl/api/cms/portal/schedules/'),
        headers: {'Authorization': 'Bearer $token'},
      ),
    );
    final items = response['items'];
    if (items is! List) {
      throw const PortalApiException(
        'The portal returned invalid schedule data.',
      );
    }
    return items
        .whereType<Map>()
        .map((item) => PortalLesson.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  Future<Map<String, dynamic>> _request(Future<http.Response> pending) async {
    late final http.Response response;
    try {
      response = await pending.timeout(const Duration(seconds: 20));
    } on TimeoutException {
      throw const PortalApiException(
        'The portal took too long to respond. Please try again.',
      );
    } on http.ClientException {
      throw const PortalApiException(
        'Could not connect to the portal. Check your internet connection and try again.',
      );
    }

    final Object? body;
    try {
      body = jsonDecode(response.body);
    } on FormatException {
      throw PortalApiException(
        'The portal returned an invalid response (HTTP ${response.statusCode}).',
      );
    }
    if (body is! Map<String, dynamic>) {
      throw const PortalApiException(
        'The portal returned an invalid response.',
      );
    }
    final data = body;
    if (response.statusCode < 200 ||
        response.statusCode >= 300 ||
        data['ok'] == false) {
      final error = data['error'];
      throw PortalApiException(
        error is String && error.isNotEmpty
            ? error
            : 'Request failed (HTTP ${response.statusCode}).',
      );
    }
    return data;
  }

  void close() {
    if (_ownsClient) _client.close();
  }
}

class PortalSession {
  const PortalSession({
    required this.token,
    required this.username,
    required this.email,
    required this.displayName,
    this.photo,
    this.application,
  });

  final String token;
  final String username;
  final String email;
  final String displayName;
  final String? photo;
  final PortalApplication? application;

  factory PortalSession.fromJson(Map<String, dynamic> json) {
    final token = json['token'];
    final username = json['username'];
    if (token is! String || token.isEmpty || username is! String) {
      throw const PortalApiException(
        'The portal login response is missing account details.',
      );
    }

    final email = json['email'] is String ? json['email'] as String : '';
    final rawApplication = json['application'];
    final application = rawApplication is Map
        ? PortalApplication.fromJson(Map<String, dynamic>.from(rawApplication))
        : null;
    final applicantName = application?.applicant ?? '';

    return PortalSession(
      token: token,
      username: username,
      email: email,
      displayName: applicantName.isNotEmpty ? applicantName : username,
      photo: json['photo'] is String ? json['photo'] as String : null,
      application: application,
    );
  }
}

class PortalApplication {
  const PortalApplication({
    required this.applicationNumber,
    required this.status,
    required this.trainingType,
    required this.trainingDuration,
    required this.applicant,
  });

  final String applicationNumber;
  final String status;
  final String trainingType;
  final String trainingDuration;
  final String applicant;

  factory PortalApplication.fromJson(Map<String, dynamic> json) {
    String readString(String key) =>
        json[key] is String ? json[key] as String : '';

    return PortalApplication(
      applicationNumber: readString('application_number'),
      status: readString('status'),
      trainingType: readString('training_type'),
      trainingDuration: readString('training_duration'),
      applicant: readString('applicant'),
    );
  }
}

class PortalLesson {
  const PortalLesson({
    required this.title,
    required this.date,
    required this.startTime,
    required this.status,
    required this.statusLabel,
    required this.course,
    required this.instructor,
    required this.isUpcoming,
  });

  final String title;
  final String date;
  final String startTime;
  final String status;
  final String statusLabel;
  final String course;
  final String instructor;
  final bool isUpcoming;

  factory PortalLesson.fromJson(Map<String, dynamic> json) {
    String readString(String key) =>
        json[key] is String ? json[key] as String : '';

    return PortalLesson(
      title: readString('title'),
      date: readString('date'),
      startTime: readString('start_time'),
      status: readString('status'),
      statusLabel: readString('status_label'),
      course: readString('course'),
      instructor: readString('instructor'),
      isUpcoming: json['is_upcoming'] == true,
    );
  }
}

class PortalApiException implements Exception {
  const PortalApiException(this.message);

  final String message;

  @override
  String toString() => message;
}
