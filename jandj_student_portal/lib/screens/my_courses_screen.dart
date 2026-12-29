import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../services/portal_api_client.dart';
import '../widgets/dashboard_ui.dart';

const Color _ink = Color(0xFF181A1F);
const Color _muted = Color(0xFF6B7280);
const Color _subtle = Color(0xFF9AA1B1);
const Color _orange = Color(0xFFF99652);
const Color _burnt = Color(0xFF964905);
const Color _cream = Color(0xFFFFF7ED);
const Color _amberBorder = Color(0xFFFFD7B8);
const Color _green = Color(0xFF0F5132);
const Color _greenBg = Color(0xFFE8F5EE);
const Color _greenBorder = Color(0xFFC6E9D6);
const Color _purple = Color(0xFF7C3AED);
const Color _cardBorder = Color(0xFFF0E5DC);

/// My Courses tab: shows the enrolled course and the backend programme catalog.
class MyCoursesScreen extends StatefulWidget {
  const MyCoursesScreen({
    super.key,
    required this.session,
    required this.apiClient,
    this.isActive = true,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final bool isActive;

  @override
  State<MyCoursesScreen> createState() => _MyCoursesScreenState();
}

class _MyCoursesScreenState extends State<MyCoursesScreen>
    with SingleTickerProviderStateMixin {
  Future<_CoursesData>? _future;
  AnimationController? _entrance;
  bool _entranceStarted = false;
  bool _loaded = false;
  final TextEditingController _searchController = TextEditingController();
  String _query = '';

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
  void didUpdateWidget(covariant MyCoursesScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isActive && !oldWidget.isActive && !_loaded) {
      _startLoad();
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    _entrance?.dispose();
    super.dispose();
  }

  void _startLoad() {
    _loaded = true;
    _ensureEntrance();
    _future = _load();
  }

  Future<_LoadResult<T>> _capture<T>(Future<T> future) async {
    try {
      return _LoadResult<T>(data: await future);
    } catch (error) {
      return _LoadResult<T>(error: error.toString());
    }
  }

  Future<_CoursesData> _load() async {
    final token = widget.session.token;
    final programsFuture = _capture(widget.apiClient.fetchPrograms());
    final certificateFuture = _capture(widget.apiClient.fetchCertificate(token));
    final programs = await programsFuture;
    final certificate = await certificateFuture;
    return _CoursesData(
      programs: programs.data ?? const [],
      programsError: programs.error,
      certificate: certificate.data,
      certificateError: certificate.error,
    );
  }

  void _reload() {
    setState(() {
      _entranceStarted = false;
      _entrance?.reset();
      _startLoad();
    });
  }

  Future<void> _refresh() async {
    final future = _load();
    setState(() {
      _future = future;
    });
    try {
      await future;
    } catch (_) {
      // FutureBuilder renders the fallback state.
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
    final start = (slot * 0.07).clamp(0.0, 0.55);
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
    return FutureBuilder<_CoursesData>(
      future: _future,
      builder: (context, snapshot) {
        final data = snapshot.data;
        if (snapshot.hasError && data == null) {
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              DashboardCard(
                title: 'Courses unavailable',
                subtitle: 'Could not load your courses',
                icon: Icons.menu_book_rounded,
                child: InlineRetryMessage(
                  message: snapshot.error.toString(),
                  onRetry: _reload,
                ),
              ),
            ],
          );
        }
        if (data == null) {
          if (_future == null) return const SizedBox.shrink();
          return const DashboardSkeleton();
        }

        _startEntranceWhenReady();

        final application = widget.session.application;
        final course = data.certificate?.course;
        final courseName = (course?.name.isNotEmpty ?? false)
            ? course!.name
            : (application?.trainingType ?? '');
        final duration = (course?.duration.isNotEmpty ?? false)
            ? course!.duration
            : (application?.trainingDuration ?? '');
        final total = course?.totalLessons ?? 0;
        final done = course?.doneLessons ?? 0;
        final finished = data.certificate?.finished == true;
        final progress = finished
            ? 1.0
            : total > 0
            ? (done / total).clamp(0.0, 1.0)
            : 0.0;
        final percent = (progress * 100).round();
        final programs = data.programs;
        final tags = programs
            .map((program) => program.tag)
            .where((tag) => tag.isNotEmpty)
            .toSet();
        final query = _query.trim().toLowerCase();
        final filtered = programs.where((program) {
          if (query.isEmpty) return true;
          return program.title.toLowerCase().contains(query) ||
              program.slug.toLowerCase().contains(query) ||
              program.tag.toLowerCase().contains(query) ||
              program.shortDescription.toLowerCase().contains(query) ||
              program.description.toLowerCase().contains(query);
        }).toList();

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
                  _CoursesHero(
                    courseName: courseName,
                    programCount: programs.length,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(
                  1,
                  _buildStats(
                    percent: percent,
                    progress: progress,
                    done: done,
                    total: total,
                    programCount: programs.length,
                    categoryCount: tags.length,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(
                  2,
                  _buildCurrentCourse(
                    data: data,
                    application: application,
                    courseName: courseName,
                    duration: duration,
                    total: total,
                    done: done,
                    progress: progress,
                    percent: percent,
                    finished: finished,
                  ),
                ),
                const SizedBox(height: 18),
                _reveal(
                  3,
                  _CatalogHeader(
                    total: programs.length,
                    shown: filtered.length,
                    hasError: data.programsError != null && programs.isEmpty,
                  ),
                ),
                if (programs.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _reveal(4, _buildSearchField()),
                ],
                const SizedBox(height: 12),
                _reveal(
                  5,
                  _buildCatalog(
                    data: data,
                    filtered: filtered,
                    courseName: courseName,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStats({
    required int percent,
    required double progress,
    required int done,
    required int total,
    required int programCount,
    required int categoryCount,
  }) {
    final cards = [
      DashboardStatCard(
        label: 'Progress',
        value: percent.toDouble(),
        suffix: '%',
        hint: total > 0 ? '$done of $total lessons' : 'Course progress',
        icon: Icons.trending_up_rounded,
        accent: _purple,
        footer: AnimatedProgressBar(value: progress, color: _purple),
      ),
      DashboardStatCard(
        label: 'Lessons done',
        value: done.toDouble(),
        hint: total > 0 ? 'of $total lessons' : 'No lessons tracked yet',
        icon: Icons.task_alt_rounded,
        accent: _green,
      ),
      DashboardStatCard(
        label: 'Programmes',
        value: programCount.toDouble(),
        hint: 'in the catalog',
        icon: Icons.menu_book_rounded,
        accent: _orange,
      ),
      DashboardStatCard(
        label: 'Categories',
        value: categoryCount.toDouble(),
        hint: 'distinct course tags',
        icon: Icons.sell_rounded,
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

  Widget _buildCurrentCourse({
    required _CoursesData data,
    required PortalApplication? application,
    required String courseName,
    required String duration,
    required int total,
    required int done,
    required double progress,
    required int percent,
    required bool finished,
  }) {
    final course = data.certificate?.course;

    Widget body;
    if (courseName.isEmpty) {
      if (data.certificateError != null) {
        body = InlineRetryMessage(
          message: data.certificateError!,
          onRetry: _reload,
        );
      } else {
        body = const _CoursesEmpty(
          icon: Icons.school_outlined,
          title: 'No active course yet',
          message:
              'Your enrolled programme will appear here once an application is linked.',
        );
      }
    } else {
      final details = <String>[
        if (duration.isNotEmpty) duration,
        if (course?.weeks != null && course!.weeks! > 0) '${course.weeks} weeks',
        if (course?.enrollmentDate.isNotEmpty ?? false)
          'Started ${formatPortalDate(course!.enrollmentDate)}',
      ];
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            courseName,
            style: PortalTypography.heading.copyWith(fontSize: 19, color: _ink),
          ),
          if (details.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              details.join(' • '),
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                color: _muted,
              ),
            ),
          ],
          const SizedBox(height: 14),
          AnimatedProgressBar(value: progress, height: 10, color: _orange),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Text(
                  total > 0
                      ? '$done of $total lessons completed'
                      : application != null
                      ? 'Lesson progress will appear once lessons are scheduled.'
                      : 'No lesson progress available yet.',
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: _muted,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '$percent%',
                style: PortalTypography.number.copyWith(
                  fontSize: 14,
                  color: _burnt,
                ),
              ),
            ],
          ),
          if (data.certificateError != null) ...[
            const SizedBox(height: 12),
            InlineRetryMessage(
              message: 'Live course progress could not be refreshed.',
              onRetry: _reload,
            ),
          ],
        ],
      );
    }

    return DashboardCard(
      title: 'Current Course',
      subtitle: 'Your enrolled training programme',
      icon: Icons.directions_car_filled_rounded,
      trailing: finished
          ? const StatusPill(
              label: 'Completed',
              background: _greenBg,
              foreground: _green,
              border: _greenBorder,
            )
          : const StatusPill(
              label: 'In progress',
              background: _cream,
              foreground: _burnt,
              border: _amberBorder,
            ),
      child: body,
    );
  }

  Widget _buildSearchField() {
    return TextField(
      controller: _searchController,
      onChanged: (value) => setState(() => _query = value),
      textInputAction: TextInputAction.search,
      style: const TextStyle(
        fontFamily: 'Inter',
        fontSize: 13.5,
        color: _ink,
      ),
      decoration: InputDecoration(
        hintText: 'Search courses…',
        hintStyle: const TextStyle(
          fontFamily: 'Inter',
          fontSize: 13,
          color: _subtle,
        ),
        prefixIcon: const Icon(Icons.search_rounded, color: _muted, size: 21),
        suffixIcon: _query.isEmpty
            ? null
            : IconButton(
                tooltip: 'Clear search',
                onPressed: () {
                  _searchController.clear();
                  setState(() => _query = '');
                },
                icon: const Icon(
                  Icons.close_rounded,
                  color: _muted,
                  size: 19,
                ),
              ),
        filled: true,
        fillColor: Colors.white,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 14,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: _cardBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: _orange, width: 1.5),
        ),
      ),
    );
  }

  Widget _buildCatalog({
    required _CoursesData data,
    required List<PortalProgram> filtered,
    required String courseName,
  }) {
    if (data.programsError != null && data.programs.isEmpty) {
      return DashboardCard(
        child: InlineRetryMessage(
          message: data.programsError!,
          onRetry: _reload,
        ),
      );
    }
    if (data.programs.isEmpty) {
      return const DashboardCard(
        child: _CoursesEmpty(
          icon: Icons.menu_book_outlined,
          title: 'No programmes yet',
          message:
              'The school has not published any programmes in the catalog yet.',
        ),
      );
    }
    if (filtered.isEmpty) {
      return DashboardCard(
        child: _CoursesEmpty(
          icon: Icons.search_off_rounded,
          title: 'No matching programmes',
          message: 'No programmes match "${_query.trim()}". Try another search.',
          action: TextButton(
            onPressed: () {
              _searchController.clear();
              setState(() => _query = '');
            },
            style: TextButton.styleFrom(foregroundColor: _burnt),
            child: const Text(
              'Clear search',
              style: TextStyle(
                fontFamily: 'Inter',
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 760 ? 2 : 1;
        const spacing = 12.0;
        final itemWidth =
            (constraints.maxWidth - spacing * (columns - 1)) / columns;
        final normalizedCourse = courseName.trim().toLowerCase();
        return Wrap(
          spacing: spacing,
          runSpacing: spacing,
          children: [
            for (final program in filtered)
              SizedBox(
                width: itemWidth,
                child: _ProgramCard(
                  program: program,
                  isCurrent:
                      normalizedCourse.isNotEmpty &&
                      program.title.trim().toLowerCase() == normalizedCourse,
                ),
              ),
          ],
        );
      },
    );
  }
}

class _CoursesData {
  const _CoursesData({
    required this.programs,
    required this.programsError,
    required this.certificate,
    required this.certificateError,
  });

  final List<PortalProgram> programs;
  final String? programsError;
  final PortalCertificate? certificate;
  final String? certificateError;
}

class _LoadResult<T> {
  const _LoadResult({this.data, this.error});

  final T? data;
  final String? error;
}

class _CoursesHero extends StatelessWidget {
  const _CoursesHero({required this.courseName, required this.programCount});

  final String courseName;
  final int programCount;

  @override
  Widget build(BuildContext context) {
    final summary = courseName.isEmpty
        ? '$programCount programme${programCount == 1 ? '' : 's'} in the catalog'
        : 'Enrolled in $courseName • $programCount programme${programCount == 1 ? '' : 's'} in the catalog';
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
              Icons.menu_book_rounded,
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
                  'My Courses',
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

class _CatalogHeader extends StatelessWidget {
  const _CatalogHeader({
    required this.total,
    required this.shown,
    required this.hasError,
  });

  final int total;
  final int shown;
  final bool hasError;

  @override
  Widget build(BuildContext context) {
    final subtitle = hasError
        ? 'Catalog unavailable'
        : shown == total
        ? '$total programme${total == 1 ? '' : 's'} available'
        : 'Showing $shown of $total programmes';
    return Row(
      children: [
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: _cream,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Icon(
            Icons.school_rounded,
            color: _burnt,
            size: 21,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Course Catalog',
                style: PortalTypography.heading.copyWith(
                  fontSize: 16,
                  color: _ink,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: const TextStyle(
                  fontFamily: 'Inter',
                  fontSize: 12,
                  color: _muted,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ProgramCard extends StatelessWidget {
  const _ProgramCard({required this.program, required this.isCurrent});

  final PortalProgram program;
  final bool isCurrent;

  @override
  Widget build(BuildContext context) {
    final description = program.shortDescription.isNotEmpty
        ? program.shortDescription
        : program.description;
    final priceLabel = program.currency.isNotEmpty &&
            program.currency != 'SLe'
        ? '${program.currency} ${program.price.toStringAsFixed(0)}'
        : formatPortalMoney(program.price);

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isCurrent ? _amberBorder : _cardBorder,
          width: isCurrent ? 1.3 : 1,
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D0F1115),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: SizedBox(
              width: 78,
              height: 78,
              child: program.image == null
                  ? _placeholder()
                  : Image.network(
                      program.image!,
                      fit: BoxFit.cover,
                      errorBuilder: (_, _, _) => _placeholder(),
                    ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(
                        program.title.isEmpty ? 'Driving programme' : program.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: PortalTypography.heading.copyWith(
                          fontSize: 15,
                          color: _ink,
                          height: 1.2,
                        ),
                      ),
                    ),
                    if (isCurrent) ...[
                      const SizedBox(width: 6),
                      const StatusPill(
                        label: 'Your course',
                        background: _greenBg,
                        foreground: _green,
                        border: _greenBorder,
                      ),
                    ],
                  ],
                ),
                if (program.tag.isNotEmpty) ...[
                  const SizedBox(height: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: _cream,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: _amberBorder),
                    ),
                    child: Text(
                      program.tag,
                      style: const TextStyle(
                        fontFamily: 'Inter',
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: _burnt,
                        height: 1.1,
                      ),
                    ),
                  ),
                ],
                if (description.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(
                    description,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 12,
                      color: _muted,
                      height: 1.4,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                Row(
                  children: [
                    if (program.duration.isNotEmpty) ...[
                      const Icon(
                        Icons.schedule_rounded,
                        size: 14,
                        color: _muted,
                      ),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          program.duration,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontFamily: 'Inter',
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: _muted,
                          ),
                        ),
                      ),
                    ],
                    const Spacer(),
                    Text(
                      priceLabel,
                      style: PortalTypography.number.copyWith(
                        fontSize: 13.5,
                        color: _burnt,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _placeholder() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_cream, Color(0xFFFFE4CC)],
        ),
      ),
      child: const Icon(
        Icons.directions_car_filled_rounded,
        color: _burnt,
        size: 30,
      ),
    );
  }
}

class _CoursesEmpty extends StatelessWidget {
  const _CoursesEmpty({
    required this.icon,
    required this.title,
    required this.message,
    this.action,
  });

  final IconData icon;
  final String title;
  final String message;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Padding(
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
          if (action != null) ...[const SizedBox(height: 6), action!],
        ],
      ),
    );
  }
}
