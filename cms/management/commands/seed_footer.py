from django.core.management.base import BaseCommand
from cms.models import SiteFooter, FooterLink, FooterSocial

QUICK_LINKS = [
    ('Home', '/'),
    ('About Us', '/about'),
    ('Programs', '/programs'),
    ('Gallery', '/gallery'),
    ('Contact', '/contact'),
]

SOCIALS = [
    {'name': 'Facebook', 'url': 'https://facebook.com', 'material_icon': 'facebook'},
    {'name': 'Instagram', 'url': 'https://instagram.com', 'material_icon': 'camera_alt'},
    {'name': 'YouTube', 'url': 'https://youtube.com', 'material_icon': 'play_circle'},
    {'name': 'TikTok', 'url': 'https://tiktok.com', 'material_icon': 'smart_display'},
]


class Command(BaseCommand):
    help = "Seed the sitewide footer with brand info, quick links, socials and contact details"

    def handle(self, *args, **options):
        footer, _ = SiteFooter.objects.update_or_create(
            id=1,
            defaults={
                'description': (
                    'NYS-certified driving school serving Brooklyn. Multi-package training, '
                    'road test escort services, and certified instructors who get you road ready.'
                ),
                'contact_title': 'Contact Us',
                'phone': '1-800-DRIVE-JJ',
                'email': 'info@jjdrivingschool.com',
                'address': '7420 Ridge Blvd, Suite 4B\nBrooklyn, NY 11209',
                'hours': 'Mon–Sat: 8:00 AM – 7:00 PM\nSunday: 9:00 AM – 4:00 PM',
                'quick_links_title': 'Quick Links',
                'social_links_title': 'Follow Us',
                'bottom_text': '',
                'is_active': True,
            },
        )

        for title, url in QUICK_LINKS:
            FooterLink.objects.update_or_create(footer=footer, title=title, defaults={'url': url})

        for social in SOCIALS:
            FooterSocial.objects.update_or_create(
                footer=footer, name=social['name'],
                defaults={'url': social['url'], 'material_icon': social['material_icon']},
            )

        self.stdout.write(self.style.SUCCESS(
            f"Seeded footer with {footer.links.count()} quick links and {footer.socials.count()} socials."
        ))