import 'package:material_ui/material_ui.dart';

import 'widgets/login_widget.dart';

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
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFF99652),
        ),
        scaffoldBackgroundColor: const Color(0xFFF8F9FB),
        fontFamily: 'Inter',
      ),
      home: const LoginScreen(),
    );
  }
}

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFFFFEFE4),
              Color(0xFFF8F9FB),
              Color(0xFFF8F9FB),
            ],
            stops: [0, 0.45, 1],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: const LoginWidget(),
            ),
          ),
        ),
      ),
    );
  }
}
