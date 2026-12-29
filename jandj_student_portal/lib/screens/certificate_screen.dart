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
const Color _line = Color(0xFFF2F3F5);
const Color _cardBorder = Color(0xFFF0E5DC);

/// Certificate tab: shows course completion, release status and certificate data.
class CertificateScreen extends StatefulWidget {
  const CertificateScreen({
    super.key,
    required this.session,
    required this.apiClient,
    this.isActive = true,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final bool isActive;

  @override
  State<CertificateScreen> createState() => _CertificateScreenState();
}

class _CertificateScreenState extends State<CertificateScreen>
    with SingleTickerProviderStateMixin {
  Future<PortalCertificate>? _future;
  AnimationController? _entrance;
  bool _entranceStarted = false;
  bool _loaded = false;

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
  void didUpdateWidget(covariant CertificateScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isActive && !oldWidget.isActive && !_loaded) {
      _startLoad();
    }
  }

  @override
  void dispose() {
    _entrance?.dispose();
    super.dispose();
  }

  void _startLoad() {
    _loaded = true;
    _ensureEntrance();
    _future = widget.apiClient.fetchCertificate(widget.session.token);
  }

  void _reload() {
    setState(() {
      _entranceStarted = false;
      _entrance?.reset();
      _startLoad();
    });
  }

  Future<void> _refresh() async {
    final future = widget.apiClient.fetchCertificate(widget.session.token);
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
    return FutureBuilder<PortalCertificate>(
      future: _future,
      builder: (context, snapshot) {
        final certificate = snapshot.data;
        if (snapshot.hasError && certificate == null) {
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              DashboardCard(
                title: 'Certificate unavailable',
                subtitle: 'Could not load your certificate',
                icon: Icons.workspace_premium_rounded,
                child: InlineRetryMessage(
                  message: snapshot.error.toString(),
                  onRetry: _reload,
                ),
              ),
            ],
          );
        }
        if (certificate == null) {
          if (_future == null) return const SizedBox.shrink();
          return const DashboardSkeleton();
        }

        _startEntranceWhenReady();

        final course = certificate.course;
        final details = certificate.certificate;
        final finished = certificate.finished;
        final published = certificate.canPrint && details != null;
        final generated = finished && details != null;
        final total = course?.totalLessons ?? 0;
        final done = course?.doneLessons ?? 0;
        final progress = finished
            ? 1.0
            : total > 0
            ? (done / total).clamp(0.0, 1.0)
            : 0.0;
        final percent = (progress * 100).round();
        final milestones =
            (finished ? 1 : 0) +
            (details != null ? 1 : 0) +
            (published ? 1 : 0);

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
                  _CertificateHero(
                    session: widget.session,
                    certificate: certificate,
                    published: published,
                    generated: generated,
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
                    milestones: milestones,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(
                  2,
                  _buildStatusCard(
                    certificate: certificate,
                    course: course,
                    details: details,
                    finished: finished,
                    published: published,
                    generated: generated,
                  ),
                ),
                const SizedBox(height: 14),
                _reveal(3, _buildCourseCard(certificate)),
                if (details != null) ...[
                  const SizedBox(height: 14),
                  _reveal(
                    4,
                    _buildPreviewCard(
                      certificate: certificate,
                      details: details,
                      published: published,
                    ),
                  ),
                ],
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
    required int milestones,
  }) {
    final cards = [
      DashboardStatCard(
        label: 'Progress',
        value: percent.toDouble(),
        suffix: '%',
        hint: total > 0 ? '$done of $total lessons' : 'Course completion',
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
        label: 'Milestones',
        value: milestones.toDouble(),
        suffix: ' / 3',
        hint: 'certificate stages reached',
        icon: Icons.workspace_premium_rounded,
        accent: _orange,
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 760 ? 3 : 2;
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

  Widget _buildStatusCard({
    required PortalCertificate certificate,
    required PortalCourseProgress? course,
    required PortalCertificateDetails? details,
    required bool finished,
    required bool published,
    required bool generated,
  }) {
    final assignedAt = details?.assignedAt ?? '';
    final String message;
    final IconData messageIcon;
    final Color messageBg;
    final Color messageBorder;
    final Color messageFg;
    final String pillLabel;
    final IconData pillIcon;
    if (published) {
      message = assignedAt.isNotEmpty
          ? 'Your certificate was published on ${formatPortalDate(assignedAt)} and is ready.'
          : 'Your certificate has been published by the school and is ready.';
      messageIcon = Icons.verified_rounded;
      messageBg = _greenBg;
      messageBorder = _greenBorder;
      messageFg = _green;
      pillLabel = 'Published';
      pillIcon = Icons.verified_rounded;
    } else if (generated) {
      message =
          'Your certificate has been generated and is awaiting release by the school. You can preview it below.';
      messageIcon = Icons.lock_clock_rounded;
      messageBg = _cream;
      messageBorder = _amberBorder;
      messageFg = _burnt;
      pillLabel = 'Awaiting release';
      pillIcon = Icons.lock_clock_rounded;
    } else if (finished) {
      message =
          'Your course is complete. Your certificate is being generated — check back shortly.';
      messageIcon = Icons.autorenew_rounded;
      messageBg = _cream;
      messageBorder = _amberBorder;
      messageFg = _burnt;
      pillLabel = 'Preparing';
      pillIcon = Icons.autorenew_rounded;
    } else {
      message = course == null
          ? (certificate.message.isNotEmpty
                ? certificate.message
                : 'Certificate information is not available for this account yet.')
          : 'Your certificate unlocks when you finish your course.';
      messageIcon = Icons.hourglass_top_rounded;
      messageBg = _cream;
      messageBorder = _amberBorder;
      messageFg = _burnt;
      pillLabel = 'In progress';
      pillIcon = Icons.hourglass_top_rounded;
    }

    final steps = <PortalJourneyStep>[
      PortalJourneyStep(
        label: 'Course completed',
        description: finished
            ? (course?.duration.isNotEmpty ?? false)
                  ? 'Completed ${course!.duration} training programme'
                  : 'All training requirements are complete'
            : 'Complete your lessons and course duration',
        done: finished,
        current: !finished,
      ),
      PortalJourneyStep(
        label: 'Certificate generated',
        description: details != null
            ? 'Certificate ${details.certificateNumber}'
            : finished
            ? 'Generating your certificate now'
            : 'Generated automatically once you finish',
        done: details != null,
        current: finished && details == null,
      ),
      PortalJourneyStep(
        label: 'Published by school',
        description: published
            ? (assignedAt.isNotEmpty
                  ? 'Released ${formatPortalDate(assignedAt)}'
                  : 'Ready for collection')
            : 'The school releases it before it becomes available',
        done: published,
        current: details != null && !published,
      ),
    ];

    return DashboardCard(
      title: 'Certificate Status',
      subtitle: 'Your completion milestones',
      icon: Icons.workspace_premium_rounded,
      iconColor: published ? _green : _burnt,
      iconBackground: published ? _greenBg : _cream,
      trailing: StatusPill(
        label: pillLabel,
        background: published ? _greenBg : _cream,
        foreground: published ? _green : _burnt,
        border: published ? _greenBorder : _amberBorder,
        icon: pillIcon,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: messageBg,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: messageBorder),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(messageIcon, size: 18, color: messageFg),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    message,
                    style: TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: messageFg,
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          PortalJourneyTimeline(steps: steps),
        ],
      ),
    );
  }

  Widget _buildCourseCard(PortalCertificate certificate) {
    final course = certificate.course;
    Widget body;
    if (course == null) {
      body = _CertificateEmpty(
        icon: Icons.school_outlined,
        title: 'No course details yet',
        message: certificate.message.isNotEmpty
            ? certificate.message
            : 'Your programme details will appear here once your application is linked.',
      );
    } else {
      final total = course.totalLessons;
      final done = course.doneLessons;
      final progress = certificate.finished
          ? 1.0
          : total > 0
          ? (done / total).clamp(0.0, 1.0)
          : 0.0;
      final percent = (progress * 100).round();
      final tiles = [
        _CertificateDetailTile(
          label: 'Programme',
          value: course.name.isEmpty ? '—' : course.name,
        ),
        _CertificateDetailTile(
          label: 'Duration',
          value: course.duration.isEmpty ? '—' : course.duration,
        ),
        _CertificateDetailTile(
          label: 'Started',
          value: formatPortalDate(course.enrollmentDate),
        ),
        _CertificateDetailTile(
          label: 'Course length',
          value: course.weeks != null && course.weeks! > 0
              ? '${course.weeks} weeks'
              : (course.duration.isEmpty ? '—' : course.duration),
        ),
        _CertificateDetailTile(
          label: 'Lessons done',
          value: '$done / $total',
        ),
        _CertificateDetailTile(
          label: 'Status',
          value: certificate.finished
              ? 'Completed'
              : (course.status.isEmpty ? 'In progress' : course.status),
        ),
      ];

      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            course.name.isEmpty ? 'Your programme' : course.name,
            style: PortalTypography.heading.copyWith(fontSize: 19, color: _ink),
          ),
          const SizedBox(height: 14),
          AnimatedProgressBar(value: progress, height: 10, color: _orange),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Text(
                  total > 0
                      ? '$done of $total lessons completed'
                      : 'Lesson progress will appear once lessons are scheduled.',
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
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, constraints) {
              final columns = constraints.maxWidth >= 520 ? 3 : 2;
              const spacing = 10.0;
              final itemWidth =
                  (constraints.maxWidth - spacing * (columns - 1)) / columns;
              return Wrap(
                spacing: spacing,
                runSpacing: spacing,
                children: [
                  for (final tile in tiles)
                    SizedBox(width: itemWidth, child: tile),
                ],
              );
            },
          ),
        ],
      );
    }

    return DashboardCard(
      title: 'Course & Progress',
      subtitle: 'Your training programme',
      icon: Icons.directions_car_filled_rounded,
      child: body,
    );
  }

  Widget _buildPreviewCard({
    required PortalCertificate certificate,
    required PortalCertificateDetails details,
    required bool published,
  }) {
    final studentName = details.studentName.isNotEmpty
        ? details.studentName
        : widget.session.displayName;
    final courseName = details.courseName.isNotEmpty
        ? details.courseName
        : (certificate.course?.name ??
              widget.session.application?.trainingType ??
              'Driving Programme');
    final completed = details.completedAt.isNotEmpty
        ? details.completedAt
        : certificate.completedAt;
    final tiles = [
      _CertificateDetailTile(
        label: 'Certificate No.',
        value: details.certificateNumber.isEmpty
            ? '—'
            : details.certificateNumber,
      ),
      _CertificateDetailTile(
        label: 'Student name',
        value: studentName.isEmpty ? '—' : studentName,
      ),
      _CertificateDetailTile(
        label: 'Application No.',
        value: details.applicationNumber.isNotEmpty
            ? details.applicationNumber
            : (widget.session.application?.applicationNumber ?? '—'),
      ),
      _CertificateDetailTile(
        label: 'Programme',
        value: courseName,
      ),
      _CertificateDetailTile(
        label: 'Duration',
        value: details.duration.isNotEmpty ? details.duration : '—',
      ),
      _CertificateDetailTile(
        label: 'Completed',
        value: formatPortalDate(completed),
      ),
    ];

    return DashboardCard(
      title: published ? 'Your Certificate' : 'Certificate Preview',
      subtitle: published
          ? 'Published by the school'
          : 'Preview — locked until released',
      icon: Icons.workspace_premium_rounded,
      iconColor: published ? _green : _burnt,
      iconBackground: published ? _greenBg : _cream,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: published
                    ? const [Color(0xFFFFF7ED), Colors.white]
                    : const [Color(0xFFF8F9FB), Colors.white],
              ),
              border: Border.all(
                color: published ? _amberBorder : _line,
                width: 1.5,
              ),
            ),
            child: Column(
              children: [
                Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: published ? _greenBg : _cream,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.workspace_premium_rounded,
                        size: 20,
                        color: published ? _green : _burnt,
                      ),
                    ),
                    const Spacer(),
                    if (!published)
                      const StatusPill(
                        label: 'Preview',
                        background: Color(0xFFF2F3F5),
                        foreground: _muted,
                        border: Color(0xFFE6E8EC),
                        icon: Icons.lock_outline_rounded,
                      )
                    else
                      const StatusPill(
                        label: 'Published',
                        background: _greenBg,
                        foreground: _green,
                        border: _greenBorder,
                        icon: Icons.verified_rounded,
                      ),
                  ],
                ),
                const SizedBox(height: 14),
                const Text(
                  'CERTIFICATE OF COMPLETION',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.4,
                    color: _burnt,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  studentName.isEmpty ? 'Student' : studentName,
                  textAlign: TextAlign.center,
                  style: PortalTypography.heading.copyWith(
                    fontSize: 21,
                    color: _ink,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'has successfully completed',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12,
                    color: _muted,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  courseName,
                  textAlign: TextAlign.center,
                  style: PortalTypography.heading.copyWith(
                    fontSize: 16,
                    color: _burnt,
                  ),
                ),
                const SizedBox(height: 14),
                Container(height: 1, color: const Color(0xFFE6E8EC)),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'CERTIFICATE NO.',
                            style: TextStyle(
                              fontFamily: 'Inter',
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                              color: _subtle,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            details.certificateNumber.isEmpty
                                ? '—'
                                : details.certificateNumber,
                            style: PortalTypography.number.copyWith(
                              fontSize: 12.5,
                              color: _ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          const Text(
                            'COMPLETED',
                            style: TextStyle(
                              fontFamily: 'Inter',
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                              color: _subtle,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            formatPortalDate(completed),
                            textAlign: TextAlign.end,
                            style: const TextStyle(
                              fontFamily: 'Inter',
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: _ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, constraints) {
              final columns = constraints.maxWidth >= 520 ? 3 : 2;
              const spacing = 10.0;
              final itemWidth =
                  (constraints.maxWidth - spacing * (columns - 1)) / columns;
              return Wrap(
                spacing: spacing,
                runSpacing: spacing,
                children: [
                  for (final tile in tiles)
                    SizedBox(width: itemWidth, child: tile),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _CertificateHero extends StatelessWidget {
  const _CertificateHero({
    required this.session,
    required this.certificate,
    required this.published,
    required this.generated,
  });

  final PortalSession session;
  final PortalCertificate certificate;
  final bool published;
  final bool generated;

  @override
  Widget build(BuildContext context) {
    final details = certificate.certificate;
    final course = certificate.course;
    final courseName = (course?.name.isNotEmpty ?? false)
        ? course!.name
        : (details?.courseName.isNotEmpty ?? false)
        ? details!.courseName
        : (session.application?.trainingType ?? '');
    final finished = certificate.finished;

    final String title;
    final String summary;
    final StatusPill statusPill;
    if (published) {
      title = 'Your certificate is ready';
      summary = courseName.isNotEmpty
          ? '${details?.studentName.isNotEmpty == true ? details!.studentName : session.displayName} • $courseName'
          : 'Published by the school and ready.';
      statusPill = const StatusPill(
        label: 'Published',
        background: _greenBg,
        foreground: _green,
        border: _greenBorder,
        icon: Icons.verified_rounded,
      );
    } else if (generated) {
      title = 'Certificate awaiting release';
      summary = courseName.isNotEmpty
          ? '$courseName • awaiting release by the school'
          : 'Generated and awaiting release by the school.';
      statusPill = const StatusPill(
        label: 'Awaiting release',
        background: _cream,
        foreground: _burnt,
        border: _amberBorder,
        icon: Icons.lock_clock_rounded,
      );
    } else if (finished) {
      title = 'Preparing your certificate';
      summary = 'Your course is complete and your certificate is being generated.';
      statusPill = const StatusPill(
        label: 'Preparing',
        background: _cream,
        foreground: _burnt,
        border: _amberBorder,
        icon: Icons.autorenew_rounded,
      );
    } else {
      title = 'Your certificate journey';
      summary = courseName.isNotEmpty
          ? 'Complete $courseName to unlock your certificate.'
          : 'Your certificate will appear here once your course is complete.';
      statusPill = const StatusPill(
        label: 'In progress',
        background: _cream,
        foreground: _burnt,
        border: _amberBorder,
        icon: Icons.hourglass_top_rounded,
      );
    }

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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(15),
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: published
                    ? const [_green, Color(0xFF1C7A4E)]
                    : const [_orange, Color(0xFFE67A2D)],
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
              Icons.workspace_premium_rounded,
              color: Colors.white,
              size: 27,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: PortalTypography.heading.copyWith(
                    fontSize: 19,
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
                const SizedBox(height: 10),
                statusPill,
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CertificateDetailTile extends StatelessWidget {
  const _CertificateDetailTile({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFAFAFB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.toUpperCase(),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 9.5,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.6,
              color: _subtle,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: _ink,
              height: 1.25,
            ),
          ),
        ],
      ),
    );
  }
}

class _CertificateEmpty extends StatelessWidget {
  const _CertificateEmpty({
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
  final String message;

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
        ],
      ),
    );
  }
}
