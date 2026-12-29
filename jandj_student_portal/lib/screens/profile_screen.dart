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
const Color _line = Color(0xFFF2F3F5);

/// Profile tab: identity, personal details, enrollment journey and account info.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({
    super.key,
    required this.session,
    this.isActive = true,
  });

  final PortalSession session;
  final bool isActive;

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen>
    with SingleTickerProviderStateMixin {
  AnimationController? _entrance;
  bool _entranceStarted = false;

  AnimationController _ensureEntrance() {
    return _entrance ??= AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
  }

  @override
  void dispose() {
    _entrance?.dispose();
    super.dispose();
  }

  void _startEntranceWhenReady() {
    if (!widget.isActive || _entranceStarted) return;
    _entranceStarted = true;
    final controller = _ensureEntrance();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) controller.forward(from: 0);
    });
  }

  Widget _reveal(int slot, Widget child) {
    final start = (slot * 0.08).clamp(0.0, 0.55);
    final end = (start + 0.45).clamp(0.0, 1.0);
    final animation = CurvedAnimation(
      parent: _ensureEntrance(),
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
    final session = widget.session;
    final application = session.application;
    final status = application?.status ?? '';

    _startEntranceWhenReady();

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _reveal(0, _ProfileIdentityHero(session: session)),
          const SizedBox(height: 14),
          _reveal(1, _buildDetailsCard(session, application)),
          const SizedBox(height: 14),
          LayoutBuilder(
            builder: (context, constraints) {
              final journey = _reveal(
                2,
                _buildJourneyCard(status),
              );
              final account = _reveal(3, _buildAccountCard(session));
              if (constraints.maxWidth >= 760) {
                return Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: journey),
                    const SizedBox(width: 14),
                    Expanded(child: account),
                  ],
                );
              }
              return Column(
                children: [journey, const SizedBox(height: 14), account],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildDetailsCard(
    PortalSession session,
    PortalApplication? application,
  ) {
    final status = application?.status ?? '';
    final phone = application?.phone ?? '';
    final items = [
      _ProfileInfoTile(
        label: 'Full name',
        value: session.displayName.isEmpty ? '—' : session.displayName,
      ),
      _ProfileInfoTile(
        label: 'Username',
        value: session.username.isEmpty ? '—' : session.username,
      ),
      _ProfileInfoTile(
        label: 'Email',
        value: session.email.isEmpty ? '—' : session.email,
      ),
      _ProfileInfoTile(
        label: 'Phone',
        value: phone.trim().isNotEmpty ? phone : '—',
      ),
      _ProfileInfoTile(
        label: 'Programme',
        value: (application?.trainingType.isNotEmpty ?? false)
            ? application!.trainingType
            : '—',
      ),
      _ProfileInfoTile(
        label: 'Duration',
        value: (application?.trainingDuration.isNotEmpty ?? false)
            ? application!.trainingDuration
            : '—',
      ),
      _ProfileInfoTile(
        label: 'Application No.',
        value: (application?.applicationNumber.isNotEmpty ?? false)
            ? application!.applicationNumber
            : '—',
      ),
      _ProfileInfoTile(
        label: 'Application status',
        value: _statusLabel(status),
        valueColor: _statusColor(status),
      ),
    ];

    return DashboardCard(
      title: 'Personal Details',
      subtitle: 'Your registration information',
      icon: Icons.badge_rounded,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final columns = constraints.maxWidth >= 620 ? 3 : 2;
          const spacing = 10.0;
          final itemWidth =
              (constraints.maxWidth - spacing * (columns - 1)) / columns;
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

  Widget _buildJourneyCard(String status) {
    final activeIndex = _journeyIndex(status);
    const definitions = [
      ('Registered', 'Account created in the portal'),
      ('Submitted', 'Application sent for review'),
      ('Approved', 'Cleared to book lessons'),
      ('In training', 'Attending scheduled lessons'),
    ];
    final steps = <PortalJourneyStep>[
      for (var i = 0; i < definitions.length; i++)
        PortalJourneyStep(
          label: definitions[i].$1,
          description: definitions[i].$2,
          done: i <= activeIndex,
          current: i == activeIndex,
        ),
    ];

    return DashboardCard(
      title: 'Enrollment Journey',
      subtitle: 'Your application progress',
      icon: Icons.route_rounded,
      child: PortalJourneyTimeline(steps: steps),
    );
  }

  Widget _buildAccountCard(PortalSession session) {
    return DashboardCard(
      title: 'Account',
      subtitle: 'Portal access',
      icon: Icons.lock_rounded,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: _cream,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: const Icon(
                  Icons.person_outline_rounded,
                  size: 20,
                  color: _burnt,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Signed in as ${session.username}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: 'Inter',
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: _ink,
                      ),
                    ),
                    if (session.email.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        session.email,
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
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: _cream,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _amberBorder),
            ),
            child: const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline_rounded, size: 17, color: _burnt),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'You are logged in with the username and password created during registration. Only approved applications can access the portal.',
                    style: TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 12,
                      color: _burnt,
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Need to update your details? Contact the school office for assistance.',
            style: TextStyle(
              fontFamily: 'Inter',
              fontSize: 11.5,
              color: _muted,
              height: 1.4,
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileIdentityHero extends StatelessWidget {
  const _ProfileIdentityHero({required this.session});

  final PortalSession session;

  @override
  Widget build(BuildContext context) {
    final application = session.application;
    final status = application?.status ?? '';
    final displayName = session.displayName.isEmpty
        ? 'Student'
        : session.displayName;

    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF181A1F), Color(0xFF2B211B)],
        ),
        boxShadow: const [
          BoxShadow(
            color: Color(0x260F1115),
            blurRadius: 22,
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Stack(
        children: [
          Positioned(
            top: -34,
            right: -22,
            child: Container(
              width: 140,
              height: 140,
              decoration: const BoxDecoration(
                color: Color(0x22F99652),
                shape: BoxShape.circle,
              ),
            ),
          ),
          Positioned(
            bottom: -46,
            left: -22,
            child: Container(
              width: 120,
              height: 120,
              decoration: const BoxDecoration(
                color: Color(0x14F99652),
                shape: BoxShape.circle,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _ProfileAvatar(
                  photo: session.photo,
                  name: displayName,
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'STUDENT PROFILE',
                        style: TextStyle(
                          fontFamily: 'Inter',
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.1,
                          color: _orange,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        displayName,
                        style: PortalTypography.heading.copyWith(
                          fontSize: 21,
                          color: Colors.white,
                          height: 1.2,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          const Icon(
                            Icons.person_outline_rounded,
                            size: 14,
                            color: Color(0xFFD0D5DD),
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              session.username,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontFamily: 'Inter',
                                fontSize: 12,
                                color: Color(0xFFD0D5DD),
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (session.email.isNotEmpty) ...[
                        const SizedBox(height: 3),
                        Row(
                          children: [
                            const Icon(
                              Icons.email_outlined,
                              size: 14,
                              color: Color(0xFFD0D5DD),
                            ),
                            const SizedBox(width: 4),
                            Expanded(
                              child: Text(
                                session.email,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontFamily: 'Inter',
                                  fontSize: 12,
                                  color: Color(0xFFD0D5DD),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          _ProfileStatusPill(status: status),
                          if (application?.applicationNumber.isNotEmpty ??
                              false)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 5,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0x1FFFFFFF),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                  color: const Color(0x33FFFFFF),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.badge_outlined,
                                    size: 13,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    application!.applicationNumber,
                                    style: const TextStyle(
                                      fontFamily: 'Inter',
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                      color: Colors.white,
                                      height: 1.1,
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
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileAvatar extends StatelessWidget {
  const _ProfileAvatar({required this.photo, required this.name});

  final String? photo;
  final String name;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 68,
      height: 68,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: _orange,
        shape: BoxShape.circle,
        border: Border.all(color: const Color(0x33FFFFFF), width: 2),
        boxShadow: const [
          BoxShadow(
            color: Color(0x33F99652),
            blurRadius: 14,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: photo == null || photo!.isEmpty
          ? _initials()
          : Image.network(
              photo!,
              fit: BoxFit.cover,
              errorBuilder: (_, _, _) => _initials(),
            ),
    );
  }

  Widget _initials() {
    final trimmed = name.trim();
    return Center(
      child: Text(
        trimmed.isEmpty ? 'S' : trimmed[0].toUpperCase(),
        style: const TextStyle(
          color: _ink,
          fontFamily: 'Montserrat',
          fontSize: 24,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _ProfileStatusPill extends StatelessWidget {
  const _ProfileStatusPill({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final normalized = status.toLowerCase();
    if (normalized == 'approved') {
      return const StatusPill(
        label: 'Approved',
        background: _greenBg,
        foreground: _green,
        border: _greenBorder,
        icon: Icons.verified_rounded,
      );
    }
    if (normalized == 'rejected') {
      return const StatusPill(
        label: 'Rejected',
        background: _redBg,
        foreground: _red,
        border: _redBorder,
        icon: Icons.error_outline_rounded,
      );
    }
    if (normalized == 'submitted' || normalized == 'draft') {
      return StatusPill(
        label: _statusLabel(status),
        background: _cream,
        foreground: _burnt,
        border: _amberBorder,
        icon: Icons.hourglass_top_rounded,
      );
    }
    return const StatusPill(
      label: 'No application',
      background: _cream,
      foreground: _burnt,
      border: _amberBorder,
      icon: Icons.info_outline_rounded,
    );
  }
}

class _ProfileInfoTile extends StatelessWidget {
  const _ProfileInfoTile({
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
            style: TextStyle(
              fontFamily: 'Inter',
              fontSize: 12.5,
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

String _statusLabel(String status) {
  final normalized = status.trim();
  if (normalized.isEmpty) return 'No application linked';
  return '${normalized[0].toUpperCase()}${normalized.substring(1)}';
}

Color _statusColor(String status) {
  switch (status.toLowerCase()) {
    case 'approved':
      return _green;
    case 'rejected':
      return _red;
    case 'submitted':
    case 'draft':
      return _burnt;
    default:
      return _muted;
  }
}

int _journeyIndex(String status) {
  switch (status.toLowerCase()) {
    case 'approved':
      return 3;
    case 'submitted':
    case 'draft':
    case 'rejected':
      return 1;
    default:
      return 0;
  }
}
