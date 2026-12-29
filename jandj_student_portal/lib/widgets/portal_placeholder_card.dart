import 'package:material_ui/material_ui.dart';

/// Shared empty-state card used by tab screens that are still being built out.
class PortalPlaceholderCard extends StatelessWidget {
  const PortalPlaceholderCard({
    super.key,
    required this.icon,
    required this.message,
  });

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 32),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: const Color(0xFFF99652), width: 1.5),
      ),
      child: Column(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: const BoxDecoration(
              color: Color(0xFFFFF7ED),
              border: Border.fromBorderSide(
                BorderSide(color: Color(0xFFF99652), width: 1.5),
              ),
            ),
            child: Icon(icon, color: const Color(0xFF964905), size: 28),
          ),
          const SizedBox(height: 14),
          Text(
            message,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: const Color(0xFF6B7280),
            ),
          ),
        ],
      ),
    );
  }
}
