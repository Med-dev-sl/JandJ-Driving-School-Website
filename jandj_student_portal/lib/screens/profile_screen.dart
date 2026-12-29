import 'package:material_ui/material_ui.dart';

import '../widgets/portal_placeholder_card.dart';

/// Profile tab screen.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('Profile', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        const PortalPlaceholderCard(
          icon: Icons.person_outline,
          message: 'Your profile details will appear here.',
        ),
      ],
    );
  }
}
