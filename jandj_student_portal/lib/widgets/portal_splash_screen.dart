import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'jandj_logo.dart';

class PortalSplashScreen extends StatefulWidget {
  const PortalSplashScreen({super.key, required this.nextScreenBuilder});

  final WidgetBuilder nextScreenBuilder;

  @override
  State<PortalSplashScreen> createState() => _PortalSplashScreenState();
}

class _PortalSplashScreenState extends State<PortalSplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _entrance;
  late final Timer _minimumDisplay;

  @override
  void initState() {
    super.initState();
    _entrance = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 850),
    )..forward();
    _minimumDisplay = Timer(const Duration(milliseconds: 1500), _openLogin);
  }

  void _openLogin() {
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(builder: widget.nextScreenBuilder),
    );
  }

  @override
  void dispose() {
    _minimumDisplay.cancel();
    _entrance.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scale = CurvedAnimation(parent: _entrance, curve: Curves.easeOutBack);

    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFFFFEFE4), Color(0xFFFFF9F4), Color(0xFFF8F9FB)],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  FadeTransition(
                    opacity: _entrance,
                    child: ScaleTransition(
                      scale: scale,
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(30),
                          border: Border.all(
                            color: const Color(0xFFF99652),
                            width: 1.5,
                          ),
                          boxShadow: const [
                            BoxShadow(
                              color: Color(0x24A94C10),
                              blurRadius: 34,
                              offset: Offset(0, 16),
                            ),
                          ],
                        ),
                        child: const JandJLogo(size: 132),
                      ),
                    ),
                  ),
                  const SizedBox(height: 28),
                  FadeTransition(
                    opacity: _entrance,
                    child: Column(
                      children: [
                        Text(
                          'J&J DRIVING SCHOOL',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(
                                color: const Color(0xFF964905),
                                fontWeight: FontWeight.w800,
                                letterSpacing: 2.2,
                              ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'STUDENT PORTAL',
                          style: Theme.of(context).textTheme.headlineSmall
                              ?.copyWith(
                                color: const Color(0xFF181A1F),
                                fontWeight: FontWeight.w800,
                                letterSpacing: 1.1,
                              ),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          'Getting your learning journey ready',
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodyMedium
                              ?.copyWith(color: const Color(0xFF6B7280)),
                        ),
                        const SizedBox(height: 28),
                        SizedBox(
                          width: 172,
                          child: TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: 1),
                            duration: const Duration(milliseconds: 1400),
                            builder: (context, value, _) {
                              return LinearProgressIndicator(
                                value: value,
                                minHeight: 4,
                                borderRadius: BorderRadius.circular(99),
                                backgroundColor: const Color(0xFFFFD7B8),
                                color: const Color(0xFFF99652),
                              );
                            },
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
