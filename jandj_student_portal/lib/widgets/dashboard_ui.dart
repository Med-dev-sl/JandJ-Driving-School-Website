import 'package:material_ui/material_ui.dart';

import '../portal_typography.dart';
import '../services/portal_api_client.dart';

const Color _orange = Color(0xFFF99652);
const Color _burnt = Color(0xFF964905);
const Color _ink = Color(0xFF181A1F);
const Color _muted = Color(0xFF6B7280);
const Color _subtle = Color(0xFF9AA1B1);
const Color _cream = Color(0xFFFFF7ED);
const Color _cardBorder = Color(0xFFF0E5DC);
const Color _line = Color(0xFFF2F3F5);

String _formatNumber(double value, int decimals) {
  final negative = value < 0;
  final fixed = value.abs().toStringAsFixed(decimals);
  final parts = fixed.split('.');
  final digits = parts[0];
  final buffer = StringBuffer();
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) buffer.write(',');
    buffer.write(digits[i]);
  }
  final formatted = parts.length > 1
      ? '${buffer.toString()}.${parts[1]}'
      : buffer.toString();
  return negative ? '-$formatted' : formatted;
}

/// Formats a monetary amount as `SLe 1,500`.
String formatPortalMoney(num value) {
  return 'SLe ${_formatNumber(value.toDouble(), 0)}';
}

/// Formats an ISO date / yyyy-MM-dd string as `30 Dec 2026`.
String formatPortalDate(String raw) {
  if (raw.trim().isEmpty) return '—';
  final parsed = DateTime.tryParse(raw.trim());
  if (parsed == null) return raw;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${parsed.day} ${months[parsed.month - 1]} ${parsed.year}';
}

/// Returns the short time (`09:00`) for a backend `HH:mm:ss` value.
String formatPortalTime(String raw) {
  if (raw.length >= 5) return raw.substring(0, 5);
  return raw.isEmpty ? '—' : raw;
}

class DashboardCard extends StatelessWidget {
  const DashboardCard({
    super.key,
    required this.child,
    this.title,
    this.subtitle,
    this.icon,
    this.iconColor = _burnt,
    this.iconBackground = _cream,
    this.trailing,
    this.padding = const EdgeInsets.all(18),
  });

  final Widget child;
  final String? title;
  final String? subtitle;
  final IconData? icon;
  final Color iconColor;
  final Color iconBackground;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _cardBorder),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0F0F1115),
            blurRadius: 22,
            offset: Offset(0, 10),
          ),
        ],
      ),
      padding: padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (title != null)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (icon != null) ...[
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: iconBackground,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(icon, color: iconColor, size: 22),
                  ),
                  const SizedBox(width: 10),
                ],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title!,
                        style: PortalTypography.heading.copyWith(
                          fontSize: 16,
                          color: _ink,
                          height: 1.2,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: const TextStyle(
                            fontFamily: 'Inter',
                            fontSize: 12,
                            color: _muted,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailing != null)
                  Padding(
                    padding: const EdgeInsets.only(left: 8),
                    child: trailing,
                  ),
              ],
            ),
          if (title != null) const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

class AnimatedCounter extends StatelessWidget {
  const AnimatedCounter({
    super.key,
    required this.value,
    this.prefix = '',
    this.suffix = '',
    this.decimals = 0,
    this.style,
    this.duration = const Duration(milliseconds: 800),
  });

  final double value;
  final String prefix;
  final String suffix;
  final int decimals;
  final TextStyle? style;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween<double>(begin: 0, end: value),
      duration: duration,
      curve: Curves.easeOutCubic,
      builder: (context, animated, _) {
        return FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(
            '$prefix${_formatNumber(animated, decimals)}$suffix',
            maxLines: 1,
            style: style,
          ),
        );
      },
    );
  }
}

class AnimatedProgressBar extends StatelessWidget {
  const AnimatedProgressBar({
    super.key,
    required this.value,
    this.height = 8,
    this.color = _orange,
    this.trackColor = _line,
  });

  final double value;
  final double height;
  final Color color;
  final Color trackColor;

  @override
  Widget build(BuildContext context) {
    final target = value.clamp(0.0, 1.0);
    return ClipRRect(
      borderRadius: BorderRadius.circular(height),
      child: Container(
        height: height,
        color: trackColor,
        alignment: Alignment.centerLeft,
        child: TweenAnimationBuilder<double>(
          tween: Tween<double>(begin: 0, end: target),
          duration: const Duration(milliseconds: 900),
          curve: Curves.easeOutCubic,
          builder: (context, animated, _) {
            return FractionallySizedBox(
              widthFactor: animated,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(height),
                  gradient: LinearGradient(
                    colors: [color, Color.lerp(color, Colors.white, 0.3)!],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class DashboardStatCard extends StatelessWidget {
  const DashboardStatCard({
    super.key,
    required this.label,
    required this.icon,
    required this.accent,
    this.value,
    this.prefix = '',
    this.suffix = '',
    this.hint = '',
    this.decimals = 0,
    this.footer,
    this.valueStyle,
  });

  final String label;
  final IconData icon;
  final Color accent;
  final double? value;
  final String prefix;
  final String suffix;
  final String hint;
  final int decimals;
  final Widget? footer;
  final TextStyle? valueStyle;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 142),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _cardBorder),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D0F1115),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  label.toUpperCase(),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontFamily: 'Inter',
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.6,
                    color: _muted,
                    height: 1.2,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: accent, size: 18),
              ),
            ],
          ),
          const SizedBox(height: 10),
          AnimatedCounter(
            value: value ?? 0,
            prefix: prefix,
            suffix: suffix,
            decimals: decimals,
            style:
                valueStyle ??
                PortalTypography.number.copyWith(
                  fontSize: 24,
                  color: _ink,
                  height: 1.05,
                ),
          ),
          const SizedBox(height: 4),
          Text(
            hint,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontFamily: 'Inter',
              fontSize: 11,
              color: _subtle,
              height: 1.25,
            ),
          ),
          if (footer != null) ...[const SizedBox(height: 10), footer!],
        ],
      ),
    );
  }
}

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    required this.background,
    required this.foreground,
    required this.border,
    this.icon,
  });

  final String label;
  final Color background;
  final Color foreground;
  final Color border;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: foreground),
            const SizedBox(width: 4),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: 'Inter',
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: foreground,
                height: 1.1,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Status pill for a [PortalLesson], sharing the dashboard colour palette.
class LessonStatusPill extends StatelessWidget {
  const LessonStatusPill({super.key, required this.lesson});

  final PortalLesson lesson;

  @override
  Widget build(BuildContext context) {
    final label = lesson.statusLabel.isNotEmpty
        ? lesson.statusLabel
        : (lesson.status.isNotEmpty ? lesson.status : 'Scheduled');
    Color background = _cream;
    Color foreground = _burnt;
    Color border = const Color(0xFFFFD7B8);
    switch (lesson.status) {
      case 'completed':
        background = const Color(0xFFE8F5EE);
        foreground = const Color(0xFF0F5132);
        border = const Color(0xFFC6E9D6);
      case 'in_progress':
        background = const Color(0xFFF5F3FF);
        foreground = const Color(0xFF7C3AED);
        border = const Color(0xFFDDD6FE);
      case 'cancelled':
        background = const Color(0xFFFEF3F2);
        foreground = const Color(0xFFB42318);
        border = const Color(0xFFFECDC9);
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

class InlineRetryMessage extends StatelessWidget {
  const InlineRetryMessage({
    super.key,
    required this.message,
    required this.onRetry,
  });

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 6, 8),
      decoration: BoxDecoration(
        color: _cream,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFFFD7B8)),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline_rounded, size: 18, color: _burnt),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                fontFamily: 'Inter',
                fontSize: 12,
                color: _burnt,
                height: 1.3,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(
              foregroundColor: _burnt,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              minimumSize: const Size(0, 36),
            ),
            child: const Text(
              'Retry',
              style: TextStyle(
                fontFamily: 'Inter',
                fontWeight: FontWeight.w700,
                fontSize: 12,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class PortalJourneyStep {
  const PortalJourneyStep({
    required this.label,
    required this.description,
    this.done = false,
    this.current = false,
  });

  final String label;
  final String description;
  final bool done;
  final bool current;
}

/// Vertical step tracker used by the certificate and profile tabs.
class PortalJourneyTimeline extends StatelessWidget {
  const PortalJourneyTimeline({super.key, required this.steps});

  final List<PortalJourneyStep> steps;

  @override
  Widget build(BuildContext context) {
    const green = Color(0xFF0F5132);
    const greenBorder = Color(0xFFC6E9D6);
    const ink = Color(0xFF181A1F);
    const muted = Color(0xFF6B7280);
    const line = Color(0xFFF2F3F5);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < steps.length; i++)
          Padding(
            padding: EdgeInsets.only(bottom: i == steps.length - 1 ? 0 : 14),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    width: 28,
                    child: Column(
                      children: [
                        Container(
                          width: 26,
                          height: 26,
                          decoration: BoxDecoration(
                            color: steps[i].done
                                ? green
                                : steps[i].current
                                ? _orange
                                : const Color(0xFFF2F3F5),
                            shape: BoxShape.circle,
                            boxShadow: steps[i].current && !steps[i].done
                                ? const [
                                    BoxShadow(
                                      color: Color(0x33F99652),
                                      blurRadius: 8,
                                      offset: Offset(0, 3),
                                    ),
                                  ]
                                : null,
                          ),
                          child: steps[i].done
                              ? const Icon(
                                  Icons.check_rounded,
                                  size: 15,
                                  color: Colors.white,
                                )
                              : Center(
                                  child: Text(
                                    '${i + 1}',
                                    style: TextStyle(
                                      fontFamily: 'Montserrat',
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      color: steps[i].current
                                          ? Colors.white
                                          : muted,
                                      height: 1,
                                    ),
                                  ),
                                ),
                        ),
                        if (i != steps.length - 1)
                          Expanded(
                            child: Container(
                              width: 2,
                              margin: const EdgeInsets.symmetric(vertical: 4),
                              color: steps[i].done ? greenBorder : line,
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  steps[i].label,
                                  style: TextStyle(
                                    fontFamily: 'Inter',
                                    fontSize: 13,
                                    fontWeight: steps[i].done ||
                                            steps[i].current
                                        ? FontWeight.w700
                                        : FontWeight.w600,
                                    color: steps[i].done ||
                                            steps[i].current
                                        ? ink
                                        : muted,
                                    height: 1.25,
                                  ),
                                ),
                              ),
                              if (steps[i].current)
                                Container(
                                  margin: const EdgeInsets.only(left: 8),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: _cream,
                                    borderRadius: BorderRadius.circular(999),
                                    border: Border.all(
                                      color: const Color(0xFFFFD7B8),
                                    ),
                                  ),
                                  child: const Text(
                                    'Current',
                                    style: TextStyle(
                                      fontFamily: 'Inter',
                                      fontSize: 9.5,
                                      fontWeight: FontWeight.w700,
                                      color: _burnt,
                                      height: 1.2,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            steps[i].description,
                            style: const TextStyle(
                              fontFamily: 'Inter',
                              fontSize: 11.5,
                              color: muted,
                              height: 1.4,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// Pulsing placeholder cards shown while dashboard data is loading.
class DashboardSkeleton extends StatefulWidget {
  const DashboardSkeleton({super.key});

  @override
  State<DashboardSkeleton> createState() => _DashboardSkeletonState();
}

class _DashboardSkeletonState extends State<DashboardSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _box(double height, {double? width, double radius = 14}) {
    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: const Color(0xFFE9ECF0),
        borderRadius: BorderRadius.circular(radius),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: Tween<double>(begin: 0.45, end: 0.9).animate(_controller),
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Row(
            children: [
              Expanded(child: _box(122)),
              const SizedBox(width: 12),
              Expanded(child: _box(122)),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: _box(122)),
              const SizedBox(width: 12),
              Expanded(child: _box(122)),
            ],
          ),
          const SizedBox(height: 16),
          _box(190, radius: 18),
          const SizedBox(height: 16),
          _box(170, radius: 18),
          const SizedBox(height: 16),
          _box(170, radius: 18),
        ],
      ),
    );
  }
}
