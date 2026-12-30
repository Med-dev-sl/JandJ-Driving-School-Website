import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest_all.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

import 'portal_api_client.dart';

DateTime? lessonStartDateTime(PortalLesson lesson) {
  return DateTime.tryParse('${lesson.date}T${lesson.startTime}');
}

abstract interface class LessonNotificationClient {
  Future<bool> initialize();
  Future<List<PendingLessonNotification>> pendingLessonNotifications();
  Future<void> scheduleLessonNotification({
    required int id,
    required String title,
    required String body,
    required DateTime scheduledAt,
  });
  Future<void> cancel(int id);
}

class PendingLessonNotification {
  const PendingLessonNotification({required this.id, required this.payload});

  final int id;
  final String? payload;
}

class LessonReminderService {
  LessonReminderService({
    LessonNotificationClient? notificationClient,
    DateTime Function()? now,
  }) : _notificationClient =
           notificationClient ?? FlutterLessonNotificationClient(),
       _now = now ?? DateTime.now;

  final LessonNotificationClient _notificationClient;
  final DateTime Function() _now;

  Future<bool> initialize() => _notificationClient.initialize();

  Future<void> reconcile(List<PortalLesson> lessons) async {
    final now = _now();
    final reminders = <int, ({PortalLesson lesson, DateTime triggerAt})>{};

    for (final lesson in lessons) {
      if (!lesson.isUpcoming || lesson.id <= 0) continue;
      final startAt = lessonStartDateTime(lesson);
      if (startAt == null) continue;
      final triggerAt = startAt.subtract(const Duration(hours: 1));
      if (triggerAt.isAfter(now)) {
        reminders[lesson.id] = (lesson: lesson, triggerAt: triggerAt);
      }
    }

    final pending = await _notificationClient.pendingLessonNotifications();
    final reminderIds = reminders.keys.toSet();
    for (final notification in pending) {
      if (notification.payload?.startsWith('lesson:') == true &&
          !reminderIds.contains(notification.id)) {
        await _notificationClient.cancel(notification.id);
      }
    }

    for (final entry in reminders.entries) {
      final lesson = entry.value.lesson;
      await _notificationClient.scheduleLessonNotification(
        id: entry.key,
        title: 'Driving lesson in 1 hour',
        body: '${lesson.title} starts at ${lesson.startTime}.',
        scheduledAt: entry.value.triggerAt,
      );
    }
  }

  List<PortalLesson> lessonsNeedingInAppAlert(List<PortalLesson> lessons) {
    final now = _now();
    return lessons.where((lesson) {
      if (!lesson.isUpcoming) return false;
      final startAt = lessonStartDateTime(lesson);
      if (startAt == null) return false;
      final remaining = startAt.difference(now);
      return !remaining.isNegative && remaining <= const Duration(hours: 1);
    }).toList()..sort((a, b) {
      return lessonStartDateTime(a)!.compareTo(lessonStartDateTime(b)!);
    });
  }
}

class FlutterLessonNotificationClient implements LessonNotificationClient {
  FlutterLessonNotificationClient({
    FlutterLocalNotificationsPlugin? plugin,
    Future<String> Function()? timeZoneIdentifier,
  }) : _plugin = plugin ?? FlutterLocalNotificationsPlugin(),
       _timeZoneIdentifier = timeZoneIdentifier ?? _getDeviceTimeZoneIdentifier;

  final FlutterLocalNotificationsPlugin _plugin;
  final Future<String> Function() _timeZoneIdentifier;

  static Future<String> _getDeviceTimeZoneIdentifier() async {
    final timezoneInfo = await FlutterTimezone.getLocalTimezone();
    return timezoneInfo.identifier;
  }

  @override
  Future<bool> initialize() async {
    tz_data.initializeTimeZones();
    final timeZone = await _timeZoneIdentifier();
    tz.setLocalLocation(tz.getLocation(timeZone));

    final initialized = await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(
          requestAlertPermission: false,
          requestBadgePermission: false,
          requestSoundPermission: false,
        ),
      ),
    );
    if (initialized != true) {
      throw StateError('Could not initialize lesson notifications.');
    }

    if (defaultTargetPlatform == TargetPlatform.android) {
      return await _plugin
              .resolvePlatformSpecificImplementation<
                AndroidFlutterLocalNotificationsPlugin
              >()
              ?.requestNotificationsPermission() ??
          false;
    }
    if (defaultTargetPlatform == TargetPlatform.iOS) {
      return await _plugin
              .resolvePlatformSpecificImplementation<
                IOSFlutterLocalNotificationsPlugin
              >()
              ?.requestPermissions(alert: true, badge: true, sound: true) ??
          false;
    }
    return true;
  }

  @override
  Future<List<PendingLessonNotification>> pendingLessonNotifications() async {
    final pending = await _plugin.pendingNotificationRequests();
    return pending
        .map(
          (notification) => PendingLessonNotification(
            id: notification.id,
            payload: notification.payload,
          ),
        )
        .toList();
  }

  @override
  Future<void> scheduleLessonNotification({
    required int id,
    required String title,
    required String body,
    required DateTime scheduledAt,
  }) {
    return _plugin.zonedSchedule(
      id: id,
      title: title,
      body: body,
      scheduledDate: tz.TZDateTime.from(scheduledAt, tz.local),
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(
          'lesson_reminders',
          'Lesson reminders',
          channelDescription: 'Reminders for scheduled driving lessons.',
          importance: Importance.high,
          priority: Priority.high,
        ),
        iOS: DarwinNotificationDetails(),
      ),
      androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
      payload: 'lesson:$id',
    );
  }

  @override
  Future<void> cancel(int id) => _plugin.cancel(id: id);
}
