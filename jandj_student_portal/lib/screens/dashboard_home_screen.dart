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
const Color _red = Color(0xFFB42318);
const Color _redBg = Color(0xFFFEF3F2);
const Color _redBorder = Color(0xFFFECDC9);
const Color _purple = Color(0xFF7C3AED);
const Color _purpleBg = Color(0xFFF5F3FF);
const Color _purpleBorder = Color(0xFFDDD6FE);
const Color _line = Color(0xFFF2F3F5);

/// Dashboard tab: animated overview of lessons, course, certificate and fees.
class DashboardHomeScreen extends StatefulWidget {
  const DashboardHomeScreen({
    super.key,
    required this.session,
    required this.apiClient,
    this.onOpenSchedules,
    this.onOpenCourses,
    this.onOpenCertificate,
  });

  final PortalSession session;
  final PortalApiClient apiClient;
  final VoidCallback? onOpenSchedules;
  final VoidCallback? onOpenCourses;
  final VoidCallback? onOpenCertificate;

  @override
  State<DashboardHomeScreen> createState() => _DashboardHomeScreenState();
}

class _DashboardHomeScreenState extends State<DashboardHomeScreen>
    with SingleTickerProviderStateMixin {
  AnimationController? _entrance;
  Future<_DashboardData>? _dataFuture;
  bool _entranceStarted = false;

  void _ensureInitialized() {
    _entrance ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    _dataFuture ??= _loadDashboard();
  }

  @override
  void initState() {
    super.initState();
    _ensureInitialized();
  }

  @override
  void dispose() {
    _entrance?.dispose();
    super.dispose();
  }

  Future<_LoadResult<T>> _capture<T>(Future<T> future) async {
    try {
      return _LoadResult<T>(data: await future);
    } catch (error) {
      return _LoadResult<T>(error: error.toString());
    }
  }

  Future<_DashboardData> _loadDashboard() async {
    final token = widget.session.token;
    final schedulesFuture = _capture(widget.apiClient.fetchSchedules(token));
    final certificateFuture = _capture(widget.apiClient.fetchCertificate(token));
    final paymentFuture = _capture(widget.apiClient.fetchPayment(token));

    final schedules = await schedulesFuture;
    final certificate = await certificateFuture;
    final payment = await paymentFuture;

    return _DashboardData(
      lessons: schedules.data ?? const [],
      schedulesError: schedules.error,
      certificate: certificate.data,
      certificateError: certificate.error,
      payment: payment.data,
      paymentError: payment.error,
    );
  }

  Future<void> _refresh() async {
    final data = await _loadDashboard();
    if (!mounted) return;
    setState(() {
      _entranceStarted = false;
      _entrance?.reset();
      _dataFuture = Future.value(data);
    });
  }

  void _reload() {
    setState(() {
      _entranceStarted = false;
      _entrance?.reset();
      _dataFuture = _loadDashboard();
    });
  }

  void _startEntranceWhenReady(bool hasData) {
    if (!hasData || _entranceStarted) return;
    _entranceStarted = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _entrance?.forward(from: 0);
    });
  }

  Widget _reveal(int slot, Widget child) {
    final start = (slot * 0.07).clamp(0.0, 0.55);
    final end = (start + 0.45).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _entrance ??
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
    _ensureInitialized();
    return FutureBuilder<_DashboardData>(
      future: _dataFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const DashboardSkeleton();
        }
        if (snapshot.hasError) {
          return ListView(
            padding: const EdgeInsets.all(20),
            children: [
              DashboardCard(
                child: InlineRetryMessage(
                  message: 'Could not load your dashboard. Please try again.',
                  onRetry: _reload,
                ),
              ),
            ],
          );
        }

        final data =
            snapshot.data ??
            const _DashboardData(
              lessons: [],
              schedulesError: null,
              certificate: null,
              certificateError: null,
              payment: null,
              paymentError: null,
            );
        _startEntranceWhenReady(true);

        return RefreshIndicator(
          color: _orange,
          onRefresh: _refresh,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _reveal(0, _buildStatsGrid(data)),
                const SizedBox(height: 14),
                _reveal(1, _buildScheduleCard(data)),
                const SizedBox(height: 14),
                _reveal(2, _buildCourseCard(data)),
                const SizedBox(height: 14),
                _reveal(3, _buildCertificateAndPayment(data)),
                const SizedBox(height: 14),
                _reveal(4, _buildApplicationCard()),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStatsGrid(_DashboardData data) {
    final lessons = data.lessons;
    final upcoming = lessons.where((lesson) => lesson.isUpcoming).length;
    final completed = lessons
        .where((lesson) => lesson.status == 'completed')
        .length;
    final totalLessons = lessons.length;
    final course = data.certificate?.course;
    final hasCourseCounts = course != null && course.totalLessons > 0;
    final total = hasCourseCounts ? course.totalLessons : totalLessons;
    final done = hasCourseCounts ? course.doneLessons : completed;
    final progress = total > 0 ? (done / total).clamp(0.0, 1.0) : 0.0;
    final percent = (progress * 100).round();
    final payment = data.payment;
    final balance = payment?.balance ?? 0;
    final balanceHint = payment == null
        ? 'Payment summary unavailable'
        : payment.status == 'paid_full'
        ? 'Paid in full'
        : payment.status == 'partial'
        ? 'Outstanding balance'
        : 'No payment recorded yet';

    final cards = [
      DashboardStatCard(
        label: 'Upcoming',
        value: upcoming.toDouble(),
        hint: '$totalLessons lessons assigned',
        icon: Icons.event_available_rounded,
        accent: _orange,
      ),
      DashboardStatCard(
        label: 'Completed',
        value: completed.toDouble(),
        hint: total > 0 ? 'of $total lessons' : 'lessons completed',
        icon: Icons.task_alt_rounded,
        accent: _green,
      ),
      DashboardStatCard(
        label: 'Progress',
        value: percent.toDouble(),
        suffix: '%',
        hint: '$done of $total lessons',
        icon: Icons.trending_up_rounded,
        accent: _purple,
        footer: AnimatedProgressBar(value: progress, color: _purple),
      ),
      DashboardStatCard(
        label: 'Balance due',
        value: balance,
        prefix: 'SLe ',
        hint: balanceHint,
        icon: Icons.account_balance_wallet_rounded,
        accent: balance > 0 ? _burnt : _green,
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

  Widget _buildScheduleCard(_DashboardData data) {
    final lessons = data.lessons;
    final upcoming = lessons.where((lesson) => lesson.isUpcoming).toList()
      ..sort((a, b) {
        return '${a.date} ${a.startTime}'.compareTo('${b.date} ${b.startTime}');
      });
    final completed = lessons
        .where((lesson) => lesson.status == 'completed')
        .length;
    final nextLesson = upcoming.isEmpty ? null : upcoming.first;
    final moreCount = upcoming.length > 3 ? 3 : upcoming.length;
    final more = upcoming.length > 1
        ? upcoming.sublist(1, moreCount)
        : const <PortalLesson>[];

    return DashboardCard(
      title: 'Upcoming Lessons',
      subtitle: '${upcoming.length} upcoming • $completed completed',
      icon: Icons.calendar_month_rounded,
      iconColor: _burnt,
      iconBackground: const Color(0xFFFFF2E8),
      trailing: widget.onOpenSchedules == null
          ? null
          : _CardLink(label: 'View all', onTap: widget.onOpenSchedules!),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (data.schedulesError != null && lessons.isEmpty)
            InlineRetryMessage(message: data.schedulesError!, onRetry: _reload)
          else if (nextLesson == null)
            const _EmptyHint(
              icon: Icons.event_busy_rounded,
              message: 'No upcoming lessons are scheduled yet.',
            )
          else ...[
            _NextLessonTile(
              lesson: nextLesson,
              onTap: widget.onOpenSchedules,
            ),
            if (more.isNotEmpty) ...[
              const SizedBox(height: 12),
              for (var i = 0; i < more.length; i++)
                Padding(
                  padding: EdgeInsets.only(top: i == 0 ? 0 : 8),
                  child: _CompactLessonRow(lesson: more[i]),
                ),
            ],
            if (data.schedulesError != null) ...[
              const SizedBox(height: 10),
              InlineRetryMessage(
                message: 'Some schedule data could not be loaded.',
                onRetry: _reload,
              ),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildCourseCard(_DashboardData data) {
    final application = widget.session.application;
    final course = data.certificate?.course;
    final courseName = (course?.name.isNotEmpty ?? false)
        ? course!.name
        : (application?.trainingType ?? '');
    final duration = (course?.duration.isNotEmpty ?? false)
        ? course!.duration
        : (application?.trainingDuration ?? '');
    final completed = data.lessons
        .where((lesson) => lesson.status == 'completed')
        .length;
    final hasCourseCounts = course != null && course.totalLessons > 0;
    final total = hasCourseCounts ? course.totalLessons : data.lessons.length;
    final done = hasCourseCounts ? course.doneLessons : completed;
    final progress = total > 0 ? (done / total).clamp(0.0, 1.0) : 0.0;
    final percent = (progress * 100).round();
    final finished = data.certificate?.finished == true;

    final details = <String>[];
    if (duration.isNotEmpty) details.add(duration);
    if (course?.weeks != null && course!.weeks! > 0) {
      details.add('${course.weeks} weeks');
    }
    if (course?.enrollmentDate.isNotEmpty ?? false) {
      details.add('Started ${formatPortalDate(course!.enrollmentDate)}');
    }

    return DashboardCard(
      title: 'Current Course',
      subtitle: 'Your active training programme',
      icon: Icons.directions_car_filled_rounded,
      iconColor: _burnt,
      iconBackground: const Color(0xFFFFF2E8),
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
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            courseName.isNotEmpty ? courseName : 'No active course',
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
                  '$done of $total lessons completed',
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: _muted,
                  ),
                ),
              ),
              Text(
                '$percent%',
                style: PortalTypography.number.copyWith(
                  fontSize: 14,
                  color: _burnt,
                ),
              ),
            ],
          ),
          if (widget.onOpenCourses != null)
            Align(
              alignment: Alignment.centerRight,
              child: _CardLink(label: 'View courses', onTap: widget.onOpenCourses!),
            ),
        ],
      ),
    );
  }

  Widget _buildCertificateAndPayment(_DashboardData data) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final certificate = _buildCertificateCard(data);
        final payment = _buildPaymentCard(data);
        if (constraints.maxWidth >= 760) {
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(child: certificate),
              const SizedBox(width: 14),
              Expanded(child: payment),
            ],
          );
        }
        return Column(
          children: [certificate, const SizedBox(height: 14), payment],
        );
      },
    );
  }

  Widget _buildCertificateCard(_DashboardData data) {
    final certificate = data.certificate;
    final course = certificate?.course;
    final courseName = (course?.name.isNotEmpty ?? false)
        ? course!.name
        : (widget.session.application?.trainingType ?? 'your course');
    final total = course?.totalLessons ?? data.lessons.length;
    final done =
        course?.doneLessons ??
        data.lessons.where((lesson) => lesson.status == 'completed').length;
    final progress = total > 0 ? (done / total).clamp(0.0, 1.0) : 0.0;

    var iconColor = _burnt;
    var iconBackground = _cream;
    final Widget body;

    if (data.certificateError != null) {
      body = InlineRetryMessage(
        message: data.certificateError!,
        onRetry: _reload,
      );
    } else if (certificate == null) {
      body = const _EmptyHint(
        icon: Icons.hourglass_empty_rounded,
        message: 'Certificate status is not available yet.',
      );
    } else if (certificate.finished && certificate.canPrint) {
      final details = certificate.certificate;
      final number = details?.certificateNumber ?? '';
      iconColor = _green;
      iconBackground = _greenBg;
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const StatusPill(
            label: 'Published',
            background: _greenBg,
            foreground: _green,
            border: _greenBorder,
            icon: Icons.verified_rounded,
          ),
          const SizedBox(height: 10),
          Text(
            'Certificate${number.isNotEmpty ? ' $number' : ''} is ready to print or download.',
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 13,
              color: _ink,
              height: 1.4,
            ),
          ),
          if (details?.completedAt.isNotEmpty ?? false) ...[
            const SizedBox(height: 4),
            Text(
              'Completed ${formatPortalDate(details!.completedAt)}',
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                color: _muted,
              ),
            ),
          ],
          if (widget.onOpenCertificate != null) ...[
            const SizedBox(height: 12),
            _PrimaryButton(
              label: 'View & print',
              icon: Icons.print_rounded,
              onTap: widget.onOpenCertificate!,
            ),
          ],
        ],
      );
    } else if (certificate.finished) {
      final number = certificate.certificate?.certificateNumber ?? '';
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const StatusPill(
            label: 'Awaiting release',
            background: _cream,
            foreground: _burnt,
            border: _amberBorder,
            icon: Icons.lock_clock_rounded,
          ),
          const SizedBox(height: 10),
          Text(
            'Certificate${number.isNotEmpty ? ' $number' : ''} has been generated and is awaiting release by the school.',
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 13,
              color: _ink,
              height: 1.4,
            ),
          ),
          if (widget.onOpenCertificate != null) ...[
            const SizedBox(height: 12),
            _OutlineButton(
              label: 'Preview certificate',
              icon: Icons.visibility_outlined,
              onTap: widget.onOpenCertificate!,
            ),
          ],
        ],
      );
    } else {
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const StatusPill(
            label: 'In progress',
            background: _cream,
            foreground: _burnt,
            border: _amberBorder,
            icon: Icons.hourglass_top_rounded,
          ),
          const SizedBox(height: 10),
          Text(
            'Your certificate unlocks when your $courseName finishes.',
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 13,
              color: _ink,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 12),
          AnimatedProgressBar(value: progress),
          const SizedBox(height: 8),
          Text(
            '$done of $total lessons completed',
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: _muted,
            ),
          ),
          if (widget.onOpenCertificate != null) ...[
            const SizedBox(height: 12),
            _OutlineButton(
              label: 'View progress',
              icon: Icons.workspace_premium_outlined,
              onTap: widget.onOpenCertificate!,
            ),
          ],
        ],
      );
    }

    return DashboardCard(
      title: 'Certificate Update',
      subtitle: 'Completion status',
      icon: Icons.workspace_premium_rounded,
      iconColor: iconColor,
      iconBackground: iconBackground,
      child: body,
    );
  }

  Widget _buildPaymentCard(_DashboardData data) {
    final payment = data.payment;

    if (data.paymentError != null && payment == null) {
      return DashboardCard(
        title: 'Payment Update',
        subtitle: 'Fees and receipts',
        icon: Icons.payments_rounded,
        child: InlineRetryMessage(
          message: data.paymentError!,
          onRetry: _reload,
        ),
      );
    }
    if (payment == null) {
      return const DashboardCard(
        title: 'Payment Update',
        subtitle: 'Fees and receipts',
        icon: Icons.payments_rounded,
        child: _EmptyHint(
          icon: Icons.receipt_long_rounded,
          message: 'Payment information is not available yet.',
        ),
      );
    }

    final status = payment.status;
    final paidInFull = status == 'paid_full';
    final partial = status == 'partial';
    final progress = payment.cost > 0
        ? (payment.paid / payment.cost).clamp(0.0, 1.0)
        : 0.0;
    final recentPayments = payment.payments.take(2).toList();

    final StatusPill statusPill;
    if (paidInFull) {
      statusPill = const StatusPill(
        label: 'Paid in full',
        background: _greenBg,
        foreground: _green,
        border: _greenBorder,
        icon: Icons.check_circle_rounded,
      );
    } else if (partial) {
      statusPill = const StatusPill(
        label: 'Balance due',
        background: _cream,
        foreground: _burnt,
        border: _amberBorder,
        icon: Icons.schedule_rounded,
      );
    } else {
      statusPill = const StatusPill(
        label: 'No payment yet',
        background: Color(0xFFF2F3F5),
        foreground: Color(0xFF475467),
        border: Color(0xFFE6E8EC),
      );
    }

    return DashboardCard(
      title: 'Payment Update',
      subtitle: 'Fees and receipts',
      icon: Icons.payments_rounded,
      iconColor: paidInFull ? _green : _burnt,
      iconBackground: paidInFull ? _greenBg : _cream,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          statusPill,
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _AmountTile(label: 'Course cost', value: payment.cost),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _AmountTile(
                  label: 'Paid',
                  value: payment.paid,
                  color: _green,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _AmountTile(
                  label: 'Balance',
                  value: payment.balance,
                  color: payment.balance > 0 ? _red : _green,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          AnimatedProgressBar(
            value: progress,
            color: payment.balance > 0 ? _orange : _green,
          ),
          if (payment.pendingVerification > 0) ...[
            const SizedBox(height: 10),
            _Notice(
              icon: Icons.hourglass_top_rounded,
              message:
                  '${formatPortalMoney(payment.pendingVerification)} awaiting verification by the school.',
            ),
          ],
          if (payment.reminderNotice.isNotEmpty) ...[
            const SizedBox(height: 10),
            _Notice(
              icon: Icons.notifications_active_rounded,
              message: payment.reminderNotice,
            ),
          ],
          if (recentPayments.isNotEmpty) ...[
            const SizedBox(height: 14),
            const Text(
              'RECENT PAYMENTS',
              style: TextStyle(
                fontFamily: 'Inter',
                fontSize: 10.5,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.7,
                color: _muted,
              ),
            ),
            const SizedBox(height: 8),
            for (var i = 0; i < recentPayments.length; i++)
              Padding(
                padding: EdgeInsets.only(top: i == 0 ? 0 : 8),
                child: _PaymentRow(payment: recentPayments[i]),
              ),
          ],
          if (payment.receipts.isNotEmpty) ...[
            const SizedBox(height: 10),
            Row(
              children: [
                const Icon(Icons.receipt_long_rounded, size: 16, color: _burnt),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '${payment.receipts.length} official receipt${payment.receipts.length == 1 ? '' : 's'} issued',
                    style: const TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: _muted,
                    ),
                  ),
                ),
              ],
            ),
          ],
          if (status == 'none' && recentPayments.isEmpty) ...[
            const SizedBox(height: 12),
            const Text(
              'No payment recorded yet — pay at our office or by mobile money.',
              style: TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                color: _muted,
                height: 1.4,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildApplicationCard() {
    final application = widget.session.application;
    return DashboardCard(
      title: 'Application',
      subtitle: 'Enrollment details',
      icon: Icons.assignment_ind_rounded,
      iconColor: _burnt,
      iconBackground: _cream,
      child: application == null
          ? const Text('No student application is linked to this account.')
          : LayoutBuilder(
              builder: (context, constraints) {
                final columns = constraints.maxWidth >= 520 ? 3 : 2;
                const spacing = 10.0;
                final itemWidth =
                    (constraints.maxWidth - spacing * (columns - 1)) / columns;
                final statusLabel = application.status.isEmpty
                    ? '—'
                    : '${application.status[0].toUpperCase()}${application.status.substring(1)}';
                final items = [
                  _DetailTile(
                    label: 'Status',
                    value: statusLabel,
                    valueColor: _applicationStatusColor(application.status),
                  ),
                  _DetailTile(
                    label: 'Application No.',
                    value: application.applicationNumber.isEmpty
                        ? '—'
                        : application.applicationNumber,
                  ),
                  _DetailTile(
                    label: 'Programme',
                    value: application.trainingType.isEmpty
                        ? '—'
                        : application.trainingType,
                  ),
                  _DetailTile(
                    label: 'Duration',
                    value: application.trainingDuration.isEmpty
                        ? '—'
                        : application.trainingDuration,
                  ),
                  if (widget.session.email.isNotEmpty)
                    _DetailTile(label: 'Email', value: widget.session.email),
                ];
                return Wrap(
                  spacing: spacing,
                  runSpacing: spacing,
                  children: [
                    for (final item in items)
                      SizedBox(width: itemWidth, child: item),
                  ],
                );
              },
            ),
    );
  }
}

class _LoadResult<T> {
  const _LoadResult({this.data, this.error});

  final T? data;
  final String? error;
}

class _DashboardData {
  const _DashboardData({
    required this.lessons,
    required this.schedulesError,
    required this.certificate,
    required this.certificateError,
    required this.payment,
    required this.paymentError,
  });

  final List<PortalLesson> lessons;
  final String? schedulesError;
  final PortalCertificate? certificate;
  final String? certificateError;
  final PortalPaymentSummary? payment;
  final String? paymentError;
}

class _NextLessonTile extends StatelessWidget {
  const _NextLessonTile({required this.lesson, this.onTap});

  final PortalLesson lesson;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final date = DateTime.tryParse(lesson.date);
    const monthNames = [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ];
    final dayLabel = date == null ? '--' : '${date.day}';
    final monthLabel = date == null ? '' : monthNames[date.month - 1];
    final meta = <String>[
      if (lesson.instructor.isNotEmpty) 'Instructor: ${lesson.instructor}',
      if (lesson.location.isNotEmpty) lesson.location,
      if (lesson.periodLabel.isNotEmpty) lesson.periodLabel,
    ];
    final title = lesson.title.isEmpty ? 'Driving lesson' : lesson.title;

    final content = Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(14),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFFFF7ED), Colors.white],
        ),
        border: Border.all(color: _amberBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 54,
            height: 62,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(12),
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFF99652), Color(0xFFE67A2D)],
              ),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x33F99652),
                  blurRadius: 10,
                  offset: Offset(0, 5),
                ),
              ],
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  dayLabel,
                  style: PortalTypography.number.copyWith(
                    color: Colors.white,
                    fontSize: 21,
                    height: 1,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  monthLabel,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.8,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: PortalTypography.heading.copyWith(
                          fontSize: 15.5,
                          color: _ink,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    _LessonStatusPill(lesson: lesson),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(
                      Icons.schedule_rounded,
                      size: 14,
                      color: _muted,
                    ),
                    const SizedBox(width: 4),
                    Flexible(
                      child: Text(
                        '${lesson.date} • ${formatPortalTime(lesson.startTime)}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: _ink,
                        ),
                      ),
                    ),
                  ],
                ),
                if (meta.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    meta.join(' • '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 11.5,
                      color: _muted,
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (onTap != null) ...[
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right_rounded, color: _subtle),
          ],
        ],
      ),
    );

    if (onTap == null) return content;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: content,
      ),
    );
  }
}

class _CompactLessonRow extends StatelessWidget {
  const _CompactLessonRow({required this.lesson});

  final PortalLesson lesson;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: const Color(0xFFFAFAFB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _line),
      ),
      child: Row(
        children: [
          const Icon(Icons.event_note_rounded, size: 18, color: _burnt),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  lesson.title.isEmpty ? 'Driving lesson' : lesson.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: _ink,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${lesson.date} • ${formatPortalTime(lesson.startTime)}${lesson.instructor.isNotEmpty ? ' • ${lesson.instructor}' : ''}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 11.5,
                    color: _muted,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          _LessonStatusPill(lesson: lesson),
        ],
      ),
    );
  }
}

class _LessonStatusPill extends StatelessWidget {
  const _LessonStatusPill({required this.lesson});

  final PortalLesson lesson;

  @override
  Widget build(BuildContext context) {
    final label = lesson.statusLabel.isNotEmpty
        ? lesson.statusLabel
        : (lesson.status.isNotEmpty ? lesson.status : 'Scheduled');
    Color background = _cream;
    Color foreground = _burnt;
    Color border = _amberBorder;
    switch (lesson.status) {
      case 'completed':
        background = _greenBg;
        foreground = _green;
        border = _greenBorder;
      case 'in_progress':
        background = _purpleBg;
        foreground = _purple;
        border = _purpleBorder;
      case 'cancelled':
        background = _redBg;
        foreground = _red;
        border = _redBorder;
      case 'rescheduled':
        background = const Color(0xFFFFFBEB);
        foreground = const Color(0xFF92400E);
        border = const Color(0xFFFDE68A);
      case 'no_show':
        background = const Color(0xFFF2F3F5);
        foreground = const Color(0xFF475467);
        border = const Color(0xFFE6E8EC);
    }
    return StatusPill(
      label: label,
      background: background,
      foreground: foreground,
      border: border,
    );
  }
}

class _AmountTile extends StatelessWidget {
  const _AmountTile({required this.label, required this.value, this.color});

  final String label;
  final double value;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: const Color(0xFFFAFAFB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: _muted,
            ),
          ),
          const SizedBox(height: 4),
          AnimatedCounter(
            value: value,
            prefix: 'SLe ',
            style: PortalTypography.number.copyWith(
              fontSize: 15,
              color: color ?? _ink,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }
}

class _PaymentRow extends StatelessWidget {
  const _PaymentRow({required this.payment});

  final PortalPayment payment;

  @override
  Widget build(BuildContext context) {
    final status = payment.status;
    final pillBg = status == 'verified'
        ? _greenBg
        : status == 'rejected'
        ? _redBg
        : _cream;
    final pillFg = status == 'verified'
        ? _green
        : status == 'rejected'
        ? _red
        : _burnt;
    final pillBorder = status == 'verified'
        ? _greenBorder
        : status == 'rejected'
        ? _redBorder
        : _amberBorder;
    final label = payment.statusLabel.isNotEmpty
        ? payment.statusLabel
        : (status.isNotEmpty ? status : 'Pending');

    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFFFCFCFD),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _line),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: _cream,
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(
              Icons.phone_iphone_rounded,
              size: 18,
              color: _burnt,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  payment.method.isEmpty ? 'Payment' : payment.method,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: _ink,
                  ),
                ),
                if (payment.createdDisplay.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    payment.createdDisplay,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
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
          const SizedBox(width: 8),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                formatPortalMoney(payment.amount),
                style: PortalTypography.number.copyWith(
                  fontSize: 12.5,
                  color: _ink,
                ),
              ),
              const SizedBox(height: 4),
              StatusPill(
                label: label,
                background: pillBg,
                foreground: pillFg,
                border: pillBorder,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _DetailTile extends StatelessWidget {
  const _DetailTile({
    required this.label,
    required this.value,
    this.valueColor,
  });

  final String label;
  final String value;
  final Color? valueColor;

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
              fontSize: 10,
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
            style: TextStyle(
              fontFamily: 'Inter',
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: valueColor ?? _ink,
              height: 1.25,
            ),
          ),
        ],
      ),
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice({required this.icon, required this.message});

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
      decoration: BoxDecoration(
        color: _cream,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _amberBorder),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: _burnt),
          const SizedBox(width: 7),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                color: _burnt,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyHint extends StatelessWidget {
  const _EmptyHint({required this.icon, required this.message});

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 22),
      decoration: BoxDecoration(
        color: const Color(0xFFFAFAFB),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _line),
      ),
      child: Column(
        children: [
          Icon(icon, size: 32, color: _subtle),
          const SizedBox(height: 8),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 12.5,
              color: _muted,
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }
}

class _CardLink extends StatelessWidget {
  const _CardLink({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: onTap,
      iconAlignment: IconAlignment.end,
      style: TextButton.styleFrom(
        foregroundColor: _burnt,
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        minimumSize: const Size(0, 32),
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
      icon: const Icon(Icons.arrow_forward_rounded, size: 15),
      label: Text(
        label,
        style: const TextStyle(
          fontFamily: 'Inter',
          fontSize: 12.5,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 42,
      child: ElevatedButton.icon(
        onPressed: onTap,
        style: ElevatedButton.styleFrom(
          backgroundColor: _orange,
          foregroundColor: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          textStyle: const TextStyle(
            fontFamily: 'Inter',
            fontSize: 13,
            fontWeight: FontWeight.w700,
          ),
          padding: const EdgeInsets.symmetric(horizontal: 12),
        ),
        icon: Icon(icon, size: 17),
        label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
      ),
    );
  }
}

class _OutlineButton extends StatelessWidget {
  const _OutlineButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 42,
      child: OutlinedButton.icon(
        onPressed: onTap,
        style: OutlinedButton.styleFrom(
          foregroundColor: _burnt,
          side: const BorderSide(color: _orange, width: 1.5),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          textStyle: const TextStyle(
            fontFamily: 'Inter',
            fontSize: 13,
            fontWeight: FontWeight.w700,
          ),
          padding: const EdgeInsets.symmetric(horizontal: 12),
        ),
        icon: Icon(icon, size: 17),
        label: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis),
      ),
    );
  }
}

Color _applicationStatusColor(String status) {
  switch (status) {
    case 'approved':
      return _green;
    case 'rejected':
      return _red;
    case 'submitted':
      return _burnt;
    default:
      return _muted;
  }
}
