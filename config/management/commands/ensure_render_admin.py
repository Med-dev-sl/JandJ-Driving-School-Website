import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = 'Ensure the configured Render administrator account exists.'

    def handle(self, *args, **options):
        username = os.environ.get('DJANGO_SUPERUSER_USERNAME')
        email = os.environ.get('DJANGO_SUPERUSER_EMAIL')
        password = os.environ.get('DJANGO_SUPERUSER_PASSWORD')

        missing = [
            name for name, value in (
                ('DJANGO_SUPERUSER_USERNAME', username),
                ('DJANGO_SUPERUSER_EMAIL', email),
                ('DJANGO_SUPERUSER_PASSWORD', password),
            )
            if not value
        ]
        if missing:
            raise CommandError(
                'Set the following Render environment variables: '
                + ', '.join(missing)
            )

        user_model = get_user_model()
        user, created = user_model.objects.get_or_create(
            **{user_model.USERNAME_FIELD: username},
            defaults={
                'email': email,
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
            },
        )
        if created:
            user.set_password(password)
            user.save(update_fields=['password'])
        else:
            user.email = email
            user.is_staff = True
            user.is_superuser = True
            user.is_active = True
            user.save(update_fields=['email', 'is_staff', 'is_superuser', 'is_active'])

        self.stdout.write(
            self.style.SUCCESS(
                f"Render administrator '{username}' is ready."
            )
        )
