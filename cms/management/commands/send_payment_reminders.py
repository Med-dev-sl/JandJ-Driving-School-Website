"""Weekly balance-reminder emails (task 3).

Run daily by an external scheduler — either `python manage.py send_payment_reminders`
or `GET /api/cms/cron/payment-reminders/?secret=<CRON_SECRET>` (Render's free plan
has no cron jobs). Cadence is enforced in code via `PaymentReminder` (one email per
student per 7 days), so a daily schedule is safest — missed days self-heal. Once a
student's balance reaches zero the chain stops automatically (the verified-payment
email with the final receipt takes over).

Logic lives in `cms.receipts.send_weekly_reminder_for` — shared with the portal
payments endpoint, which fires the same reminder as a safety net.
"""
from django.core.management.base import BaseCommand

from cms.receipts import send_weekly_reminder_for
from config.models import StudentApplication


class Command(BaseCommand):
    help = "Send weekly outstanding-balance reminder emails until each student is paid in full."

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Report who would be emailed without sending.')
        parser.add_argument('--force', action='store_true', help='Ignore the 7-day cadence (send to everyone now).')

    def handle(self, *args, **opts):
        dry = opts['dry_run']
        force = opts['force']
        counts = {'sent': 0, 'dry': 0, 'cadence': 0, 'settled': 0, 'no_email': 0, 'error': 0}

        qs = StudentApplication.objects.exclude(status='rejected').filter(email__isnull=False).exclude(email='')
        for app in qs.iterator():
            outcome, detail = send_weekly_reminder_for(app, dry_run=dry, force=force)
            counts[outcome] = counts.get(outcome, 0) + 1
            if outcome in ('sent', 'dry'):
                self.stdout.write(f"  {'WOULD EMAIL' if dry else 'SENT'} {detail}")
            elif outcome == 'error':
                self.stdout.write(self.style.ERROR(f"  ERROR {app.email}: {detail}"))

        mode = 'DRY RUN — ' if dry else ''
        self.stdout.write(self.style.SUCCESS(
            f"{mode}reminders: {counts['sent']} sent, {counts['cadence']} skipped (cadence), "
            f"{counts['settled']} settled/no cost, {counts['no_email']} no email, {counts['error']} errors"))
