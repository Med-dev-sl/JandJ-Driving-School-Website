import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:jandj_student_portal/main.dart';

void main() {
  testWidgets('Login widget shows logo, fields and button', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JandJPortalApp());

    expect(find.text('Student Login'), findsOneWidget);
    expect(find.text('Username / Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.byType(TextFormField), findsNWidgets(2));
    expect(find.byType(Image), findsOneWidget);
    expect(find.text('Login'), findsOneWidget);
  });

  testWidgets('Login widget validates empty fields', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JandJPortalApp());

    await tester.tap(find.text('Login'));
    await tester.pump();

    expect(find.text('Enter your username or email'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
  });

  testWidgets('Login widget submits valid credentials', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(const JandJPortalApp());

    await tester.enterText(
      find.byType(TextFormField).first,
      'student@jandj.com',
    );
    await tester.enterText(find.byType(TextFormField).last, 'password123');
    await tester.tap(find.text('Login'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 800));

    expect(find.text('Signed in as student@jandj.com'), findsOneWidget);
  });
}
