import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../services/portal_api_client.dart';
import '../widgets/dashboard_ui.dart';

const Color _ink = Color(0xFF181A1F);
const Color _muted = Color(0xFF6B7280);
const Color _orange = Color(0xFFF99652);
const Color _burnt = Color(0xFF964905);
const Color _cream = Color(0xFFFFF7ED);
const Color _amberBorder = Color(0xFFFFD7B8);
const Color _green = Color(0xFF0F5132);
const Color _purple = Color(0xFF7C3AED);
const Color _line = Color(0xFFF2F3F5);
const Color _cardBorder = Color(0xFFF0E5DC);

enum _ScheduleFilter { upcoming, past, all }

/// My Schedules tab: fetches the student's lessons and groups them by date.
class MySchedulesScreen extends StatefulWidget {
  const MySchedulesScreen({
    super.key,
    required this.session,
    required this.apiClient,
    this.onSchedulesLoaded,
    this.isActive = true,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final ValueChanged<List<PortalLesson>>? onSchedulesLoaded;
  final bool isActive;

  @override
  State<MySchedulesScreen> createState() => _MySchedulesScreenState();
}

class _MySchedulesScreenState extends State<MySchedulesScreen>
    with SingleTickerProviderStateMixin {
  Future<List<PortalLesson>>? _future;
  AnimationController? _entrance;
  bool _entranceStarted = false;
  bool _loaded = false;
  _ScheduleFilter _filter = _ScheduleFilter.upcoming;

  void _ensureEntrance() {
    _entrance ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
  }

  @override
  void initState() {
    super.initState();
    if (widget.isActive) _startLoad();
  }

  @override
  void didUpdateWidget(covariant MySchedulesScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isActive && !oldWidget.isActive && !_loaded) {
      _startLoad();
    }
  }

  void _startLoad() {
    _loaded = true;
    _ensureEntrance();
    _future = _loadSchedules();
  }

  Future<List<PortalLesson>> _loadSchedules() async {
    final lessons = await widget.apiClient.fetchSchedules(widget.session.token);
    widget.onSchedulesLoaded?.call(lessons);
    return lessons;
  }

  @override
  void dispose() {
    _entrance?.dispose();
    super.dispose();
  }

  void _reload() {
    setState(() {
      _entranceStarted = false;
      _entrance?.reset();
      _startLoad();
    });
  }

  Future<void> _refresh() async {
    final future = _loadSchedules();
    setState(() {
      _future = future;
    });
    try {
      await future;
    } catch (_) {
      // FutureBuilder renders the error state with a retry action.
    }
  }

  void _startEntranceWhenReady() {
    if (_entranceStarted) return;
    _entranceStarted = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _entrance?.forward(from: 0);
    });
  }

  Widget _reveal(int slot, Widget child) {
    final start = (slot * 0.08).clamp(0.0, 0.55);
    final end = (start + 0.45).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent:
          _entrance ??
          (_entrance = AnimationController(
            vsync: this,
            duration: const Duration(milliseconds: 900),
          )),
      curve: Interval(start, end, curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(0, 0.06),
          end: Offset.zero,
        ).animate(animation),
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<PortalLesson>>(
      future: _future,
      builder: (context, snapshot) {
        final lessons = snapshot.data;
        if (snapshot.hasError && lessons == null) {
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              DashboardCard(
                title: 'Schedules unavailable',
                subtitle: 'Could not fetch your lessons',
                icon: Icons.event_busy_rounded,
                child: InlineRetryMessage(
                  message: snapshot.error.toString(),
                  onRetry: _reload,
                ),
              ),
            ],
          );
        }
        if (lessons == null) {
          if (_future == null) return const SizedBox.shrink();
          return const DashboardSkeleton();
        }

        _startEntranceWhenReady();

        final upcoming = lessons.where((lesson) => lesson.isUpcoming).toList()
          ..sort(_compareLessons);
        final completed = lessons
            .where((lesson) => lesson.status == 'completed')
            .length;
        final totalMinutes = lessons.fold<int>(
          0,
          (sum, lesson) => sum + lesson.durationMinutes,
        );
        final nextLesson = upcoming.isEmpty ? null : upcoming.first;

        return RefreshIndicator(
          color: _orange,
          onRefresh: _refresh,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _reveal(
                  0,
                  _SchedulesHero(
                    total: lessons.length,
                    upcoming: upcoming.length,
                    nextLesson: nextLesson,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(
                  1,
                  _buildStats(
                    total: lessons.length,
                    upcoming: upcoming.length,
                    completed: completed,
                    totalMinutes: totalMinutes,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(
                  2,
                  _FilterBar(
                    filter: _filter,
                    counts: {
                      _ScheduleFilter.upcoming: upcoming.length,
                      _ScheduleFilter.past: lessons.length - upcoming.length,
                      _ScheduleFilter.all: lessons.length,
                    },
                    onChanged: (filter) => setState(() => _filter = filter),
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(3, _buildLessonList(lessons, nextLesson)),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStats({
    required int total,
    required int upcoming,
    required int completed,
    required int totalMinutes,
  }) {
    final hours = totalMinutes / 60;
    final cards = [
      DashboardStatCard(
        label: 'Upcoming',
        value: upcoming.toDouble(),
        hint: 'lessons booked',
        icon: Icons.event_available_rounded,
        accent: _orange,
      ),
      DashboardStatCard(
        label: 'Completed',
        value: completed.toDouble(),
        hint: 'lessons done',
        icon: Icons.task_alt_rounded,
        accent: _green,
      ),
      DashboardStatCard(
        label: 'Assigned',
        value: total.toDouble(),
        hint: 'total lessons',
        icon: Icons.assignment_rounded,
        accent: _purple,
      ),
      DashboardStatCard(
        label: 'Training time',
        value: hours,
        suffix: 'h',
        decimals: totalMinutes % 60 == 0 ? 0 : 1,
        hint: 'booked lesson time',
        icon: Icons.schedule_rounded,
        accent: _burnt,
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 760 ? 4 : 2;
        const spacing = 12.0;
        final itemWidth =
            (constraints.maxWidth - spacing * (columns - 1)) / columns;
        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: [
            for (final card in cards)
              SizedBox(width: itemWidth, child: card),
          ],
        );
      },
    );
  }

  Widget _buildLessonList(
    List<PortalLesson> lessons,
    PortalLesson? nextLesson,
  ) {
    final filtered = lessons.where((lesson) {
      switch (_filter) {
        case _ScheduleFilter.upcoming:
          return lesson.isUpcoming;
        case _ScheduleFilter.past:
          return !lesson.isUpcoming;
        case _ScheduleFilter.all:
          return true;
      }
    }).toList()..sort((a, b) {
      final result = _compareLessons(a, b);
      return _filter == _ScheduleFilter.past ? -result : result;
    });

    if (filtered.isEmpty) {
      return _SchedulesEmpty(filter: _filter);
    }

    final groups = <String, List<PortalLesson>>{};
    for (final lesson in filtered) {
      groups.putIfAbsent(lesson.date, () => []).add(lesson);
    }

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 260),
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeInCubic,
      transitionBuilder: (child, animation) {
        return FadeTransition(
          opacity: animation,
          child: SlideTransition(
            position: Tween<Offset>(
              begin: const Offset(0, 0.03),
              end: Offset.zero,
            ).animate(animation),
            child: child,
          ),
        );
      },
      child: Column(
        key: ValueKey(_filter),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < groups.length; i++) ...[
            if (i > 0) const SizedBox(height: 14),
            _DateGroupCard(
              date: groups.keys.elementAt(i),
              lessons: groups.values.elementAt(i),
              nextLesson: nextLesson,
            ),
          ],
        ],
      ),
    );
  }
}

class _SchedulesHero extends StatelessWidget {
  const _SchedulesHero({
    required this.total,
    required this.upcoming,
    required this.nextLesson,
  });

  final int total;
  final int upcoming;
  final PortalLesson? nextLesson;

  @override
  Widget build(BuildContext context) {
    final parts = <String>[
      '$total assigned',
      '$upcoming upcoming',
      if (nextLesson != null)
        'Next ${formatPortalDate(nextLesson!.date)} at ${formatPortalTime(nextLesson!.startTime)}',
    ];
    final summary = total == 0
        ? 'Lessons assigned by the school will appear here.'
        : parts.join(' • ');

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFFFF2E8), Colors.white],
        ),
        border: Border.all(color: _cardBorder),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0F1115),
            blurRadius: 22,
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(15),
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [_orange, Color(0xFFE67A2D)],
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x33F99652),
                  blurRadius: 12,
                  offset: Offset(0, 6),
                ),
              ],
            ),
            child: const Icon(
              Icons.event_available_rounded,
              color: Colors.white,
              size: 26,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Your driving lessons',
                  style: PortalTypography.heading.copyWith(
                    fontSize: 20,
                    color: _ink,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  summary,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12.5,
                    color: _muted,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterBar extends StatelessWidget {
  const _FilterBar({
    required this.filter,
    required this.counts,
    required this.onChanged,
  });

  final _ScheduleFilter filter;
  final Map<_ScheduleFilter, int> counts;
  final ValueChanged<_ScheduleFilter> onChanged;

  static const _labels = {
    _ScheduleFilter.upcoming: 'Upcoming',
    _ScheduleFilter.past: 'Past',
    _ScheduleFilter.all: 'All',
  };

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFF2F3F5),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          for (final value in _ScheduleFilter.values)
            Expanded(
              child: _FilterTab(
                label: _labels[value]!,
                count: counts[value] ?? 0,
                selected: filter == value,
                onTap: () => onChanged(value),
              ),
            ),
        ],
      ),
    );
  }
}

class _FilterTab extends StatelessWidget {
  const _FilterTab({
    required this.label,
    required this.count,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: '$label, $count',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOutCubic,
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
          decoration: BoxDecoration(
            color: selected ? Colors.white : Colors.transparent,
            borderRadius: BorderRadius.circular(11),
            border: Border.all(
              color: selected ? _cardBorder : Colors.transparent,
            ),
            boxShadow: selected
                ? const [
                    BoxShadow(
                      color: Color(0x140F1115),
                      blurRadius: 8,
                      offset: Offset(0, 2),
                    ),
                  ]
                : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12.5,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
                    color: selected ? _burnt : _muted,
                  ),
                ),
              ),
              const SizedBox(width: 5),
              Container(
                constraints: const BoxConstraints(minWidth: 18),
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
                decoration: BoxDecoration(
                  color: selected ? _cream : const Color(0xFFE6E8EC),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '$count',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'Montserrat',
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: selected ? _burnt : _muted,
                    height: 1.2,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DateGroupCard extends StatelessWidget {
  const _DateGroupCard({
    required this.date,
    required this.lessons,
    required this.nextLesson,
  });

  final String date;
  final List<PortalLesson> lessons;
  final PortalLesson? nextLesson;

  @override
  Widget build(BuildContext context) {
    return DashboardCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: _cream,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.calendar_today_rounded,
                  size: 17,
                  color: _burnt,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  _formatLongDate(date),
                  style: PortalTypography.heading.copyWith(
                    fontSize: 14.5,
                    color: _ink,
                    height: 1.25,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              StatusPill(
                label:
                    '${lessons.length} lesson${lessons.length == 1 ? '' : 's'}',
                background: const Color(0xFFF2F3F5),
                foreground: const Color(0xFF475467),
                border: const Color(0xFFE6E8EC),
              ),
            ],
          ),
          const SizedBox(height: 12),
          for (var i = 0; i < lessons.length; i++) ...[
            if (i > 0) const SizedBox(height: 10),
            _ScheduleTile(
              lesson: lessons[i],
              isNext: _isSameLesson(lessons[i], nextLesson),
            ),
          ],
        ],
      ),
    );
  }
}

class _ScheduleTile extends StatelessWidget {
  const _ScheduleTile({required this.lesson, required this.isNext});

  final PortalLesson lesson;
  final bool isNext;

  @override
  Widget build(BuildContext context) {
    final accent = _parseHexColor(lesson.color) ?? _orange;
    final title = lesson.title.isEmpty ? 'Driving lesson' : lesson.title;
    final period = lesson.periodLabel.isNotEmpty
        ? lesson.periodLabel
        : lesson.period;
    final detailParts = <String>[
      if (lesson.durationMinutes > 0) '${lesson.durationMinutes} min',
      if (period.isNotEmpty) period,
    ];
    if (lesson.dayLabel.isNotEmpty) detailParts.add(lesson.dayLabel);

    final meta = <Widget>[
      if (lesson.instructor.isNotEmpty)
        _MetaChip(
          icon: Icons.person_outline_rounded,
          text: 'Instructor: ${lesson.instructor}',
        ),
      if (lesson.course.isNotEmpty)
        _MetaChip(icon: Icons.menu_book_outlined, text: lesson.course),
      if (lesson.location.isNotEmpty)
        _MetaChip(icon: Icons.place_outlined, text: lesson.location),
      if (lesson.vehicle.isNotEmpty)
        _MetaChip(icon: Icons.directions_car_outlined, text: lesson.vehicle),
    ];

    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: isNext ? null : const Color(0xFFFAFAFB),
        gradient: isNext
            ? const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [_cream, Colors.white],
              )
            : null,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isNext ? _amberBorder : _line,
          width: isNext ? 1.2 : 1,
        ),
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(width: 4, color: accent),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(13),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(
                          width: 48,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                formatPortalTime(lesson.startTime),
                                style: PortalTypography.number.copyWith(
                                  fontSize: 15.5,
                                  color: _ink,
                                  height: 1.15,
                                ),
                              ),
                              if (lesson.endTime.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  formatPortalTime(lesson.endTime),
                                  style: const TextStyle(
                                    fontFamily: 'Inter',
                                    fontSize: 11,
                                    color: _muted,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (isNext)
                                const Padding(
                                  padding: EdgeInsets.only(bottom: 3),
                                  child: Text(
                                    'NEXT UP',
                                    style: TextStyle(
                                      fontFamily: 'Inter',
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w700,
                                      letterSpacing: 0.8,
                                      color: _burnt,
                                    ),
                                  ),
                                ),
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(
                                    child: Text(
                                      title,
                                      style: PortalTypography.heading.copyWith(
                                        fontSize: 14.5,
                                        color: _ink,
                                        height: 1.2,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  LessonStatusPill(lesson: lesson),
                                ],
                              ),
                              if (detailParts.isNotEmpty) ...[
                                const SizedBox(height: 3),
                                Text(
                                  detailParts.join(' • '),
                                  style: const TextStyle(
                                    fontFamily: 'Inter',
                                    fontSize: 11.5,
                                    color: _muted,
                                    height: 1.3,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (meta.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: meta,
                      ),
                    ],
                    if (lesson.description.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Text(
                        lesson.description,
                        style: const TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 12,
                          color: _muted,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MetaChip extends StatelessWidget {
  const _MetaChip({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: _line),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: _muted),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: Color(0xFF475467),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SchedulesEmpty extends StatelessWidget {
  const _SchedulesEmpty({required this.filter});

  final _ScheduleFilter filter;

  @override
  Widget build(BuildContext context) {
    final IconData icon;
    final String title;
    final String message;
    switch (filter) {
      case _ScheduleFilter.upcoming:
        icon = Icons.event_busy_rounded;
        title = 'No upcoming lessons';
        message =
            'You have no upcoming lessons. The school will assign your driving lessons here once scheduled.';
      case _ScheduleFilter.past:
        icon = Icons.history_rounded;
        title = 'No past lessons';
        message = 'Completed or past lessons will appear here.';
      case _ScheduleFilter.all:
        icon = Icons.calendar_month_outlined;
        title = 'No lessons assigned yet';
        message =
            'Your driving lessons will appear here once the school schedules them.';
    }

    return DashboardCard(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
        child: Column(
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: _cream,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Icon(icon, color: _burnt, size: 28),
            ),
            const SizedBox(height: 12),
            Text(
              title,
              textAlign: TextAlign.center,
              style: PortalTypography.heading.copyWith(
                fontSize: 16,
                color: _ink,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 12.5,
                color: _muted,
                height: 1.45,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

int _compareLessons(PortalLesson a, PortalLesson b) {
  final dateCompare = a.date.compareTo(b.date);
  if (dateCompare != 0) return dateCompare;
  return a.startTime.compareTo(b.startTime);
}

bool _isSameLesson(PortalLesson lesson, PortalLesson? target) {
  if (target == null) return false;
  if (lesson.id != 0 && target.id != 0) return lesson.id == target.id;
  return lesson.date == target.date &&
      lesson.startTime == target.startTime &&
      lesson.title == target.title;
}

String _formatLongDate(String raw) {
  final parsed = DateTime.tryParse(raw.trim());
  if (parsed == null) return raw.isEmpty ? 'Unscheduled' : raw;
  const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return '${weekdays[parsed.weekday - 1]}, ${parsed.day} '
      '${months[parsed.month - 1]} ${parsed.year}';
}

Color? _parseHexColor(String raw) {
  var value = raw.trim();
  if (value.isEmpty) return null;
  if (value.startsWith('#')) value = value.substring(1);
  if (value.length == 3) {
    value = value.split('').map((char) => '$char$char').join();
  }
  if (value.length == 6) {
    final parsed = int.tryParse(value, radix: 16);
    if (parsed != null) return Color(0xFF000000 | parsed);
  }
  if (value.length == 8) {
    final parsed = int.tryParse(value, radix: 16);
    if (parsed != null) return Color(parsed);
  }
  return null;
}
