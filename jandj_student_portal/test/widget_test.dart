import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:jandj_student_portal/main.dart';
import 'package:jandj_student_portal/portal_typography.dart';
import 'package:jandj_student_portal/widgets/animated_label.dart';
import 'package:jandj_student_portal/widgets/jandj_logo.dart';

void main() {
  testWidgets('App renders the logo and animated portal label', (tester) async {
    await tester.pumpWidget(const JandJPortalApp());

    expect(find.byType(JandJLogo), findsOneWidget);
    expect(find.text('Student Portal'), findsOneWidget);
    expect(
      tester.widget<Text>(find.text('Student Portal')).style?.fontFamily,
      'Poppins',
    );
    expect(
      tester
          .widget<Text>(
            find.text('Drive with confidence. Arrive with purpose.'),
          )
          .style
          ?.fontFamily,
      'Inter',
    );
    expect(
      find.byWidgetPredicate(
        (widget) =>
            widget is AnimatedLabel &&
            widget.text == 'Drive with confidence. Arrive with purpose.',
      ),
      findsOneWidget,
    );
    expect(
      tester.widget<Image>(find.byType(Image)).image,
      isA<AssetImage>().having(
        (image) => image.assetName,
        'assetName',
        'logo.jpeg',
      ),
    );
    expect(PortalTypography.textTheme.headlineSmall?.fontFamily, 'Poppins');
    expect(PortalTypography.textTheme.bodyMedium?.fontFamily, 'Inter');
    expect(PortalTypography.speed.fontFamily, 'Montserrat');
    expect(PortalTypography.price.fontFamily, 'Montserrat');
  });
}
