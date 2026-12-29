import 'package:material_ui/material_ui.dart';

import '../widgets/portal_placeholder_card.dart';

/// My Schedules tab screen.
class MySchedulesScreen extends StatelessWidget {
  const MySchedulesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('My Schedules', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        const PortalPlaceholderCard(
          icon: Icons.event_outlined,
          message: 'Your lesson timetable will appear here.',
        ),
      ],
    );
  }
}
