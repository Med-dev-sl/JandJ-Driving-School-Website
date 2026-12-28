import 'package:material_ui/material_ui.dart';

class JandJLogo extends StatelessWidget {
  const JandJLogo({super.key, this.size = 180});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'J & J Driving School logo',
      image: true,
      child: Image.asset(
        'logo.jpeg',
        width: size,
        height: size,
        fit: BoxFit.contain,
        excludeFromSemantics: true,
      ),
    );
  }
}
