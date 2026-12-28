import 'package:material_ui/material_ui.dart';

import 'portal_typography.dart';
import 'widgets/animated_label.dart';
import 'widgets/jandj_logo.dart';

void main() {
  runApp(const JandJPortalApp());
}

class JandJPortalApp extends StatelessWidget {
  const JandJPortalApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'J&J Student Portal',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFF99652)),
        fontFamily: PortalTypography.bodyFontFamily,
        textTheme: PortalTypography.textTheme,
      ),
      home: Scaffold(
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const JandJLogo(),
              const SizedBox(height: 20),
              Text(
                'Student Portal',
                style: PortalTypography.heading.copyWith(fontSize: 24),
              ),
              const SizedBox(height: 8),
              const AnimatedLabel(
                text: '',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
