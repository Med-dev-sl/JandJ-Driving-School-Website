import 'package:material_ui/material_ui.dart';

import '../widgets/portal_placeholder_card.dart';

/// Certificate tab screen.
class CertificateScreen extends StatelessWidget {
  const CertificateScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text('Certificate', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        const PortalPlaceholderCard(
          icon: Icons.workspace_premium_outlined,
          message: 'Your certificate status will appear here.',
        ),
      ],
    );
  }
}
