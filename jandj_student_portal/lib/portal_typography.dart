import 'package:material_ui/material_ui.dart';

class PortalTypography {
  static const headingFontFamily = 'Poppins';
  static const bodyFontFamily = 'Inter';
  static const metricsFontFamily = 'Montserrat';

  static const heading = TextStyle(
    fontFamily: headingFontFamily,
    fontWeight: FontWeight.w700,
  );
  static const body = TextStyle(
    fontFamily: bodyFontFamily,
    fontWeight: FontWeight.w400,
  );
  static const number = TextStyle(
    fontFamily: metricsFontFamily,
    fontWeight: FontWeight.w700,
    fontFeatures: [FontFeature.tabularFigures()],
  );
  static const speed = number;
  static const price = number;

  static const textTheme = TextTheme(
    displayLarge: heading,
    displayMedium: heading,
    displaySmall: heading,
    headlineLarge: heading,
    headlineMedium: heading,
    headlineSmall: heading,
    titleLarge: heading,
    titleMedium: heading,
    titleSmall: heading,
    bodyLarge: body,
    bodyMedium: body,
    bodySmall: body,
    labelLarge: body,
    labelMedium: body,
    labelSmall: body,
  );
}
