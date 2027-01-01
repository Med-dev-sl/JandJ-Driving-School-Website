import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

const portalApiBaseUrl = 'https://jandj-backend-cuue.onrender.com';

class PortalApiClient {
  PortalApiClient({
    http.Client? client,
    this.baseUrl = portalApiBaseUrl,
    this.requestTimeout = const Duration(seconds: 90),
    this.retryDelay = const Duration(seconds: 2),
  }) : _client = client ?? http.Client(),
       _ownsClient = client == null;

  final http.Client _client;
  final bool _ownsClient;
  final String baseUrl;

  /// Total time allowed for a request, including waking up a sleeping
  /// backend (the free Render instance can take 30-60s to boot).
  final Duration requestTimeout;

  /// Delay between retries while the backend is still starting up.
  final Duration retryDelay;

  Future<PortalSession> login(String usernameOrEmail, String password) async {
    final response = await _request(
      () => _client.post(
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
    final response = await _get('/api/cms/portal/schedules/', token);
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

  Future<List<PortalProgram>> fetchPrograms() async {
    final response = await _request(
      () => _client.get(Uri.parse('$baseUrl/api/cms/programs/')),
    );
    final items = response['programs'];
    if (items is! List) {
      throw const PortalApiException(
        'The portal returned invalid course data.',
      );
    }
    return items
        .whereType<Map>()
        .map((item) => PortalProgram.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  Future<PortalCertificate> fetchCertificate(String token) async {
    final response = await _get('/api/cms/portal/certificate/', token);
    return PortalCertificate.fromJson(response);
  }

  Future<PortalPaymentSummary> fetchPayment(String token) async {
    final response = await _get('/api/cms/portal/payment/', token);
    return PortalPaymentSummary.fromJson(response);
  }

  Future<Map<String, dynamic>> _get(String path, String token) {
    return _request(
      () => _client.get(
        Uri.parse('$baseUrl$path'),
        headers: {'Authorization': 'Bearer $token'},
      ),
    );
  }

  Future<Map<String, dynamic>> _request(
    Future<http.Response> Function() send,
  ) async {
    final deadline = DateTime.now().add(requestTimeout);
    var connectionAttempts = 0;

    while (true) {
      final remaining = deadline.difference(DateTime.now());
      if (remaining <= Duration.zero) {
        throw const PortalApiException(
          'The portal took too long to respond. Please try again.',
        );
      }

      final http.Response response;
      try {
        response = await send().timeout(remaining);
      } on TimeoutException {
        throw const PortalApiException(
          'The portal took too long to respond. Please try again.',
        );
      } on http.ClientException {
        connectionAttempts++;
        if (connectionAttempts >= 2 || DateTime.now().isAfter(deadline)) {
          throw const PortalApiException(
            'Could not connect to the portal. Check your internet connection and try again.',
          );
        }
        await Future<void>.delayed(retryDelay);
        continue;
      }

      // Render returns 502/503/504 (often an HTML "Service waking up" page)
      // while a sleeping free service is starting. Keep retrying until the
      // request deadline instead of failing the login.
      if (_isStartingUpResponse(response)) {
        if (DateTime.now().isAfter(deadline)) {
          throw const PortalApiException(
            'The portal is still starting up. Please try again in a moment.',
          );
        }
        await Future<void>.delayed(retryDelay);
        continue;
      }

      return _decodeResponse(response);
    }
  }

  bool _isStartingUpResponse(http.Response response) {
    if (response.statusCode == 502 ||
        response.statusCode == 503 ||
        response.statusCode == 504) {
      return true;
    }
    return response.statusCode >= 500 &&
        response.body.contains('Service waking up');
  }

  Map<String, dynamic> _decodeResponse(http.Response response) {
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

String _readString(Map<String, dynamic> json, String key) {
  final value = json[key];
  return value is String ? value : '';
}

double _readDouble(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value.trim()) ?? 0;
  return 0;
}

int _readInt(Map<String, dynamic> json, String key) {
  final value = json[key];
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value.trim()) ?? 0;
  return 0;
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
    final topPhoto = json['photo'] is String ? json['photo'] as String : null;

    return PortalSession(
      token: token,
      username: username,
      email: email,
      displayName: applicantName.isNotEmpty ? applicantName : username,
      photo: topPhoto ?? application?.photo,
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
    this.phone = '',
    this.photo,
  });

  final String applicationNumber;
  final String status;
  final String trainingType;
  final String trainingDuration;
  final String applicant;
  final String? phone;
  final String? photo;

  factory PortalApplication.fromJson(Map<String, dynamic> json) {
    return PortalApplication(
      applicationNumber: _readString(json, 'application_number'),
      status: _readString(json, 'status'),
      trainingType: _readString(json, 'training_type'),
      trainingDuration: _readString(json, 'training_duration'),
      applicant: _readString(json, 'applicant'),
      phone: _readString(json, 'phone'),
      photo: _readString(json, 'photo').isEmpty
          ? null
          : _readString(json, 'photo'),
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
    this.id = 0,
    this.description = '',
    this.endTime = '',
    this.durationMinutes = 0,
    this.period = '',
    this.periodLabel = '',
    this.dayLabel = '',
    this.location = '',
    this.vehicle = '',
    this.color = '',
  });

  final int id;
  final String title;
  final String description;
  final String date;
  final String startTime;
  final String endTime;
  final int durationMinutes;
  final String period;
  final String periodLabel;
  final String dayLabel;
  final String status;
  final String statusLabel;
  final String course;
  final String instructor;
  final String location;
  final String vehicle;
  final String color;
  final bool isUpcoming;

  factory PortalLesson.fromJson(Map<String, dynamic> json) {
    return PortalLesson(
      id: _readInt(json, 'id'),
      title: _readString(json, 'title'),
      description: _readString(json, 'description'),
      date: _readString(json, 'date'),
      startTime: _readString(json, 'start_time'),
      endTime: _readString(json, 'end_time'),
      durationMinutes: _readInt(json, 'duration_minutes'),
      period: _readString(json, 'period'),
      periodLabel: _readString(json, 'period_label'),
      dayLabel: _readString(json, 'day_label'),
      status: _readString(json, 'status'),
      statusLabel: _readString(json, 'status_label'),
      course: _readString(json, 'course'),
      instructor: _readString(json, 'instructor'),
      location: _readString(json, 'location'),
      vehicle: _readString(json, 'vehicle'),
      color: _readString(json, 'color'),
      isUpcoming: json['is_upcoming'] == true,
    );
  }
}

class PortalProgram {
  const PortalProgram({
    required this.id,
    required this.title,
    required this.slug,
    required this.description,
    required this.shortDescription,
    required this.duration,
    required this.price,
    required this.currency,
    required this.tag,
    this.image,
  });

  final int id;
  final String title;
  final String slug;
  final String description;
  final String shortDescription;
  final String duration;
  final double price;
  final String currency;
  final String tag;
  final String? image;

  factory PortalProgram.fromJson(Map<String, dynamic> json) {
    final rawImage = json['image'];
    return PortalProgram(
      id: _readInt(json, 'id'),
      title: _readString(json, 'title'),
      slug: _readString(json, 'slug'),
      description: _readString(json, 'description'),
      shortDescription: _readString(json, 'short_description'),
      duration: _readString(json, 'duration'),
      price: _readDouble(json, 'price'),
      currency: _readString(json, 'currency'),
      tag: _readString(json, 'tag'),
      image: rawImage is String && rawImage.isNotEmpty ? rawImage : null,
    );
  }
}

class PortalCertificate {
  const PortalCertificate({
    required this.finished,
    required this.canPrint,
    this.finishReason = '',
    this.completedAt = '',
    this.message = '',
    this.certificate,
    this.course,
  });

  final bool finished;
  final bool canPrint;
  final String finishReason;
  final String completedAt;
  final String message;
  final PortalCertificateDetails? certificate;
  final PortalCourseProgress? course;

  factory PortalCertificate.fromJson(Map<String, dynamic> json) {
    final rawCertificate = json['certificate'];
    final rawCourse = json['course'];
    return PortalCertificate(
      finished: json['finished'] == true,
      canPrint: json['can_print'] == true,
      finishReason: _readString(json, 'finish_reason'),
      completedAt: _readString(json, 'completed_at'),
      message: _readString(json, 'message'),
      certificate: rawCertificate is Map
          ? PortalCertificateDetails.fromJson(
              Map<String, dynamic>.from(rawCertificate),
            )
          : null,
      course: rawCourse is Map
          ? PortalCourseProgress.fromJson(Map<String, dynamic>.from(rawCourse))
          : null,
    );
  }
}

class PortalCertificateDetails {
  const PortalCertificateDetails({
    required this.certificateNumber,
    required this.studentName,
    required this.courseName,
    required this.duration,
    required this.status,
    this.applicationNumber = '',
    this.completedAt = '',
    this.assignedAt = '',
  });

  final String certificateNumber;
  final String studentName;
  final String applicationNumber;
  final String courseName;
  final String duration;
  final String completedAt;
  final String status;
  final String assignedAt;

  factory PortalCertificateDetails.fromJson(Map<String, dynamic> json) {
    return PortalCertificateDetails(
      certificateNumber: _readString(json, 'certificate_number'),
      studentName: _readString(json, 'student_name'),
      applicationNumber: _readString(json, 'application_number'),
      courseName: _readString(json, 'course_name'),
      duration: _readString(json, 'duration'),
      completedAt: _readString(json, 'completed_at'),
      status: _readString(json, 'status'),
      assignedAt: _readString(json, 'assigned_at'),
    );
  }
}

class PortalCourseProgress {
  const PortalCourseProgress({
    required this.name,
    required this.duration,
    required this.enrollmentDate,
    required this.totalLessons,
    required this.doneLessons,
    required this.status,
    this.weeks,
  });

  final String name;
  final String duration;
  final String enrollmentDate;
  final int? weeks;
  final int totalLessons;
  final int doneLessons;
  final String status;

  factory PortalCourseProgress.fromJson(Map<String, dynamic> json) {
    final rawWeeks = json['weeks'];
    int? weeks;
    if (rawWeeks is num) {
      weeks = rawWeeks.toInt();
    } else if (rawWeeks is String) {
      weeks = int.tryParse(rawWeeks.trim());
    }
    return PortalCourseProgress(
      name: _readString(json, 'name'),
      duration: _readString(json, 'duration'),
      enrollmentDate: _readString(json, 'enrollment_date'),
      weeks: weeks,
      totalLessons: _readInt(json, 'total_lessons'),
      doneLessons: _readInt(json, 'done_lessons'),
      status: _readString(json, 'status'),
    );
  }
}

class PortalPaymentSummary {
  const PortalPaymentSummary({
    required this.status,
    required this.cost,
    required this.paid,
    required this.balance,
    required this.verified,
    required this.pendingVerification,
    this.payments = const [],
    this.receipts = const [],
    this.reminderNotice = '',
    this.hasApplication = false,
  });

  final String status;
  final double cost;
  final double paid;
  final double balance;
  final double verified;
  final double pendingVerification;
  final List<PortalPayment> payments;
  final List<PortalReceipt> receipts;
  final String reminderNotice;
  final bool hasApplication;

  factory PortalPaymentSummary.fromJson(Map<String, dynamic> json) {
    final rawPayments = json['payments'];
    final rawReceipts = json['receipts'];
    return PortalPaymentSummary(
      status: _readString(json, 'status'),
      cost: _readDouble(json, 'cost'),
      paid: _readDouble(json, 'paid'),
      balance: _readDouble(json, 'balance'),
      verified: _readDouble(json, 'verified'),
      pendingVerification: _readDouble(json, 'pending_verification'),
      payments: rawPayments is List
          ? rawPayments
                .whereType<Map>()
                .map(
                  (item) =>
                      PortalPayment.fromJson(Map<String, dynamic>.from(item)),
                )
                .toList()
          : const [],
      receipts: rawReceipts is List
          ? rawReceipts
                .whereType<Map>()
                .map(
                  (item) =>
                      PortalReceipt.fromJson(Map<String, dynamic>.from(item)),
                )
                .toList()
          : const [],
      reminderNotice: _readString(json, 'reminder_notice'),
      hasApplication: json['application'] is Map,
    );
  }
}

class PortalPayment {
  const PortalPayment({
    required this.id,
    required this.method,
    required this.amount,
    required this.status,
    required this.statusLabel,
    this.payerPhone = '',
    this.reference = '',
    this.createdDisplay = '',
    this.createdAt = '',
  });

  final int id;
  final String method;
  final String payerPhone;
  final double amount;
  final String reference;
  final String status;
  final String statusLabel;
  final String createdDisplay;
  final String createdAt;

  factory PortalPayment.fromJson(Map<String, dynamic> json) {
    return PortalPayment(
      id: _readInt(json, 'id'),
      method: _readString(json, 'method'),
      payerPhone: _readString(json, 'payer_phone'),
      amount: _readDouble(json, 'amount'),
      reference: _readString(json, 'reference'),
      status: _readString(json, 'status'),
      statusLabel: _readString(json, 'status_label'),
      createdDisplay: _readString(json, 'created_display'),
      createdAt: _readString(json, 'created_at'),
    );
  }
}

class PortalReceipt {
  const PortalReceipt({
    required this.id,
    required this.receiptNumber,
    required this.amount,
    required this.balanceAfter,
    required this.status,
    required this.statusLabel,
    this.issuedDisplay = '',
    this.method = '',
  });

  final int id;
  final String receiptNumber;
  final double amount;
  final double balanceAfter;
  final String status;
  final String statusLabel;
  final String issuedDisplay;
  final String method;

  factory PortalReceipt.fromJson(Map<String, dynamic> json) {
    return PortalReceipt(
      id: _readInt(json, 'id'),
      receiptNumber: _readString(json, 'receipt_number'),
      amount: _readDouble(json, 'amount'),
      balanceAfter: _readDouble(json, 'balance_after'),
      status: _readString(json, 'status'),
      statusLabel: _readString(json, 'status_label'),
      issuedDisplay: _readString(json, 'issued_display'),
      method: _readString(json, 'method'),
    );
  }
}

class PortalApiException implements Exception {
  const PortalApiException(this.message);

  final String message;

  @override
  String toString() => message;
}
