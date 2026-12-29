import 'package:material_ui/material_ui.dart';

import '../widgets/portal_placeholder_card.dart';

/// My Courses tab screen.
class MyCoursesScreen extends StatelessWidget {
  const MyCoursesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('My Courses', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        const PortalPlaceholderCard(
          icon: Icons.menu_book_outlined,
          message: 'Your enrolled courses will appear here.',
        ),
      ],
    );
  }
}
