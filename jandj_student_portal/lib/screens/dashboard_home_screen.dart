import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../services/portal_api_client.dart';

/// Dashboard tab: welcome card, application summary, and lesson overview.
class DashboardHomeScreen extends StatefulWidget {
  const DashboardHomeScreen({
    super.key,
    required this.session,
    required this.apiClient,
  });

  final PortalSession session;
  final PortalApiClient apiClient;

  @override
  State<DashboardHomeScreen> createState() => _DashboardHomeScreenState();
}

class _DashboardHomeScreenState extends State<DashboardHomeScreen> {
  late Future<List<PortalLesson>> _schedules;

  @override
  void initState() {
    super.initState();
    _schedules = widget.apiClient.fetchSchedules(widget.session.token);
  }

  void _reloadSchedules() {
    setState(() {
      _schedules = widget.apiClient.fetchSchedules(widget.session.token);
    });
  }

  @override
  Widget build(BuildContext context) {
    final application = widget.session.application;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        _WelcomeCard(session: widget.session),
        const SizedBox(height: 16),
        _ApplicationCard(
          application: application,
          email: widget.session.email,
        ),
        const SizedBox(height: 16),
        _scheduleCard(),
      ],
    );
  }

  Widget _scheduleCard() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('My lessons', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            FutureBuilder<List<PortalLesson>>(
              future: _schedules,
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(
                    child: Padding(
                      padding: EdgeInsets.all(12),
                      child: CircularProgressIndicator(),
                    ),
                  );
                }
                if (snapshot.hasError) {
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        snapshot.error.toString(),
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                      TextButton.icon(
                        onPressed: _reloadSchedules,
                        icon: const Icon(Icons.refresh),
                        label: const Text('Try again'),
                      ),
                    ],
                  );
                }

                final lessons = snapshot.data ?? const <PortalLesson>[];
                final upcoming = lessons
                    .where((lesson) => lesson.isUpcoming)
                    .toList();
                final completed = lessons
                    .where((lesson) => lesson.status == 'completed')
                    .length;
                final nextLesson = upcoming.isEmpty ? null : upcoming.first;

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        _LessonMetric(
                          label: 'Upcoming',
                          value: upcoming.length,
                        ),
                        const SizedBox(width: 12),
                        _LessonMetric(label: 'Completed', value: completed),
                        const SizedBox(width: 12),
                        _LessonMetric(label: 'Assigned', value: lessons.length),
                      ],
                    ),
                    const SizedBox(height: 16),
                    if (nextLesson == null)
                      const Text('No upcoming lessons are scheduled.')
                    else
                      _NextLesson(lesson: nextLesson),
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _WelcomeCard extends StatelessWidget {
  const _WelcomeCard({required this.session});

  final PortalSession session;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: const Color(0xFF181A1F),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            CircleAvatar(
              radius: 28,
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
                      ),
                    )
                  : null,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'STUDENT DASHBOARD',
                    style: TextStyle(
                      color: Color(0xFFF99652),
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.1,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Welcome, ${session.displayName}',
                    style: const TextStyle(
                      color: Colors.white,
                      fontFamily: 'Poppins',
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  if (session.email.isNotEmpty)
                    Text(
                      session.email,
                      style: const TextStyle(color: Color(0xFFD0D5DD)),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ApplicationCard extends StatelessWidget {
  const _ApplicationCard({required this.application, required this.email});

  final PortalApplication? application;
  final String email;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Application', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            if (application == null)
              const Text('No student application is linked to this account.')
            else ...[
              _ApplicationRow(
                label: 'Status',
                value: application!.status == 'approved'
                    ? 'Approved'
                    : application!.status,
              ),
              if (application!.applicationNumber.isNotEmpty)
                _ApplicationRow(
                  label: 'Application number',
                  value: application!.applicationNumber,
                ),
              if (application!.trainingType.isNotEmpty)
                _ApplicationRow(
                  label: 'Program',
                  value: application!.trainingType,
                ),
              if (application!.trainingDuration.isNotEmpty)
                _ApplicationRow(
                  label: 'Duration',
                  value: application!.trainingDuration,
                ),
              if (email.isNotEmpty)
                _ApplicationRow(label: 'Email', value: email),
            ],
          ],
        ),
      ),
    );
  }
}

class _ApplicationRow extends StatelessWidget {
  const _ApplicationRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 140,
            child: Text(
              label,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: const Color(0xFF6B7280),
              ),
            ),
          ),
          Expanded(child: Text(value)),
        ],
      ),
    );
  }
}

class _LessonMetric extends StatelessWidget {
  const _LessonMetric({required this.label, required this.value});

  final String label;
  final int value;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: const BoxDecoration(color: Color(0xFFFFF2E8)),
        child: Column(
          children: [
            Text(
              '$value',
              style: PortalTypography.number.copyWith(
                fontSize: 22,
                color: const Color(0xFF964905),
              ),
            ),
            Text(
              label,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.labelSmall,
            ),
          ],
        ),
      ),
    );
  }
}

class _NextLesson extends StatelessWidget {
  const _NextLesson({required this.lesson});

  final PortalLesson lesson;

  @override
  Widget build(BuildContext context) {
    final time = lesson.startTime.length >= 5
        ? lesson.startTime.substring(0, 5)
        : lesson.startTime;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        border: Border.all(color: const Color(0xFFE6E8EC)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'NEXT LESSON',
            style: TextStyle(
              color: Color(0xFF964905),
              fontSize: 11,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.8,
            ),
          ),
          const SizedBox(height: 6),
          Text(lesson.title.isEmpty ? 'Driving lesson' : lesson.title),
          Text('${lesson.date} • $time'),
          if (lesson.instructor.isNotEmpty)
            Text('Instructor: ${lesson.instructor}'),
          if (lesson.course.isNotEmpty) Text('Course: ${lesson.course}'),
        ],
      ),
    );
  }
}
