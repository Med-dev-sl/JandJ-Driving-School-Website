import 'package:material_ui/material_ui.dart';

/// A single destination in a [CurvedNavigationBar].
class CurvedNavItem {
  const CurvedNavItem({
    required this.icon,
    required this.activeIcon,
    required this.label,
  });

  final IconData icon;
  final IconData activeIcon;
  final String label;
}

/// A bottom navigation bar with a curved notch that follows the active item.
///
/// Unlike icon-only variants, every item shows its [CurvedNavItem.label] so
/// students can read each destination at a glance.
class CurvedNavigationBar extends StatelessWidget {
  const CurvedNavigationBar({
    super.key,
    required this.items,
    required this.currentIndex,
    required this.onTap,
    this.backgroundColor = const Color(0xFF0F1115),
    this.buttonColor = const Color(0xFFF99652),
    this.activeColor = const Color(0xFFF99652),
    this.inactiveColor = const Color(0xFFAEB4C0),
    this.height = 86,
  }) : assert(items.length > 1),
       assert(currentIndex >= 0 && currentIndex < items.length);

  final List<CurvedNavItem> items;
  final int currentIndex;
  final ValueChanged<int> onTap;
  final Color backgroundColor;
  final Color buttonColor;
  final Color activeColor;
  final Color inactiveColor;
  final double height;

  static const double _topInset = 14;
  static const double _curveHalfWidth = 56;
  static const double _curveDepth = 26;
  static const double _buttonSize = 44;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final itemWidth = width / items.length;
        final targetCenter = itemWidth * (currentIndex + 0.5);

        return TweenAnimationBuilder<double>(
          tween: Tween<double>(end: targetCenter),
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOutCubic,
          builder: (context, animatedCenter, _) {
            final clampedCenter = animatedCenter.clamp(
              _curveHalfWidth + 8,
              width - _curveHalfWidth - 8,
            );

            return SizedBox(
              width: width,
              height: height,
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _CurvedBarPainter(
                        centerX: clampedCenter,
                        color: backgroundColor,
                      ),
                    ),
                  ),
                  Positioned.fill(
                    child: Row(
                      children: [
                        for (var i = 0; i < items.length; i++)
                          Expanded(
                            child: _NavBarItem(
                              item: items[i],
                              selected: i == currentIndex,
                              activeColor: activeColor,
                              inactiveColor: inactiveColor,
                              onTap: () => onTap(i),
                            ),
                          ),
                      ],
                    ),
                  ),
                  Positioned(
                    top: 2,
                    left: animatedCenter - _buttonSize / 2,
                    child: _ActiveButton(
                      icon: items[currentIndex].activeIcon,
                      color: buttonColor,
                      size: _buttonSize,
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}

class _NavBarItem extends StatelessWidget {
  const _NavBarItem({
    required this.item,
    required this.selected,
    required this.activeColor,
    required this.inactiveColor,
    required this.onTap,
  });

  final CurvedNavItem item;
  final bool selected;
  final Color activeColor;
  final Color inactiveColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: item.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.only(top: 30),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                height: 24,
                child: Opacity(
                  opacity: selected ? 0 : 1,
                  child: Icon(item.icon, size: 22, color: inactiveColor),
                ),
              ),
              const SizedBox(height: 4),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 3),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    item.label,
                    maxLines: 1,
                    style: TextStyle(
                      fontFamily: 'Inter',
                      fontSize: 10.5,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
                      color: selected ? activeColor : inactiveColor,
                      height: 1.2,
                    ),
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

class _ActiveButton extends StatelessWidget {
  const _ActiveButton({
    required this.icon,
    required this.color,
    required this.size,
  });

  final IconData icon;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        boxShadow: const [
          BoxShadow(
            color: Color(0x400F1115),
            blurRadius: 12,
            offset: Offset(0, 6),
          ),
        ],
      ),
      child: Icon(icon, color: Colors.white, size: 24),
    );
  }
}

class _CurvedBarPainter extends CustomPainter {
  const _CurvedBarPainter({required this.centerX, required this.color});

  final double centerX;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    const top = CurvedNavigationBar._topInset;
    const halfWidth = CurvedNavigationBar._curveHalfWidth;
    const depth = CurvedNavigationBar._curveDepth;

    final cx = centerX.clamp(
      halfWidth + 8,
      size.width - halfWidth - 8,
    );

    final path = Path()
      ..moveTo(0, top)
      ..lineTo(cx - halfWidth, top)
      ..cubicTo(
        cx - halfWidth * 0.55,
        top,
        cx - halfWidth * 0.62,
        top + depth,
        cx,
        top + depth,
      )
      ..cubicTo(
        cx + halfWidth * 0.62,
        top + depth,
        cx + halfWidth * 0.55,
        top,
        cx + halfWidth,
        top,
      )
      ..lineTo(size.width, top)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();

    canvas.drawShadow(path, const Color(0x66000000), 8, false);
    canvas.drawPath(path, Paint()..color = color);

    // Thin orange accent along the curved top edge.
    final edge = Path()
      ..moveTo(0, top)
      ..lineTo(cx - halfWidth, top)
      ..cubicTo(
        cx - halfWidth * 0.55,
        top,
        cx - halfWidth * 0.62,
        top + depth,
        cx,
        top + depth,
      )
      ..cubicTo(
        cx + halfWidth * 0.62,
        top + depth,
        cx + halfWidth * 0.55,
        top,
        cx + halfWidth,
        top,
      )
      ..lineTo(size.width, top);
    canvas.drawPath(
      edge,
      Paint()
        ..color = const Color(0x55F99652)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2,
    );
  }

  @override
  bool shouldRepaint(_CurvedBarPainter oldDelegate) {
    return oldDelegate.centerX != centerX || oldDelegate.color != color;
  }
}
