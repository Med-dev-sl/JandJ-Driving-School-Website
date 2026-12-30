import 'package:flutter_test/flutter_test.dart';
import 'package:jandj_student_portal/services/lesson_reminder_service.dart';
import 'package:jandj_student_portal/services/portal_api_client.dart';
import 'package:timezone/data/latest_all.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

void main() {
  final now = DateTime(2026, 12, 30, 8);

  test('bundled timezone data includes Africa/Freetown', () {
    tz_data.initializeTimeZones();

    expect(tz.getLocation('Africa/Freetown').name, 'Africa/Freetown');
  });

  test('schedules a lesson alert one hour before backend start time', () async {
    final client = _FakeLessonNotificationClient();
    final service = LessonReminderService(
      notificationClient: client,
      now: () => now,
    );

    await service.reconcile([
      _lesson(id: 12, date: '2026-12-30', time: '10:30:00'),
    ]);

    expect(client.scheduled, hasLength(1));
    expect(client.scheduled.single.id, 12);
    expect(client.scheduled.single.scheduledAt, DateTime(2026, 12, 30, 9, 30));
  });

  test('reconciles changed and removed backend lessons', () async {
    final client = _FakeLessonNotificationClient()
      ..pending = const [
        PendingLessonNotification(id: 7, payload: 'lesson:7'),
        PendingLessonNotification(id: 8, payload: 'lesson:8'),
      ];
    final service = LessonReminderService(
      notificationClient: client,
      now: () => now,
    );

    await service.reconcile([
      _lesson(id: 7, date: '2026-12-30', time: '11:00:00'),
    ]);

    expect(client.cancelled, [8]);
    expect(client.scheduled.single.scheduledAt, DateTime(2026, 12, 30, 10));
  });

  test('keeps lessons within one hour as in-app alerts without scheduling a past alert', () async {
    final client = _FakeLessonNotificationClient();
    final service = LessonReminderService(
      notificationClient: client,
      now: () => DateTime(2026, 12, 30, 9, 45),
    );
    final lesson = _lesson(id: 3, date: '2026-12-30', time: '10:30:00');

    await service.reconcile([lesson]);

    expect(client.scheduled, isEmpty);
    expect(service.lessonsNeedingInAppAlert([lesson]), [lesson]);
  });
}

PortalLesson _lesson({
  required int id,
  required String date,
  required String time,
  bool isUpcoming = true,
}) {
  return PortalLesson(
    id: id,
    title: 'Road Skills',
    date: date,
    startTime: time,
    status: 'scheduled',
    statusLabel: 'Scheduled',
    course: 'Beginner Driving',
    instructor: 'Instructor',
    isUpcoming: isUpcoming,
  );
}

class _FakeLessonNotificationClient implements LessonNotificationClient {
  List<PendingLessonNotification> pending = [];
  final scheduled =
      <({int id, String title, String body, DateTime scheduledAt})>[];
  final cancelled = <int>[];

  @override
  Future<void> cancel(int id) async {
    cancelled.add(id);
  }

  @override
  Future<bool> initialize() async => true;

  @override
  Future<List<PendingLessonNotification>> pendingLessonNotifications() async =>
      pending;

  @override
  Future<void> scheduleLessonNotification({
    required int id,
    required String title,
    required String body,
    required DateTime scheduledAt,
  }) async {
    scheduled.add((id: id, title: title, body: body, scheduledAt: scheduledAt));
  }
}
