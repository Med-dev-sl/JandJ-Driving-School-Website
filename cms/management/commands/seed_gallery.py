from django.core.management.base import BaseCommand
from cms.models import GalleryHero, GalleryItem

ITEMS = [
    {
        'category': 'trainers', 'title': 'Mastering Precision Steering', 'is_video': False,
        'description': 'Coach Marcus guiding student through complex parallel parking maneuvers.',
        'order': 1,
    },
    {
        'category': 'vehicles', 'title': 'Inside Our Dual-Control BMWs', 'is_video': True, 'duration': '02:15',
        'description': 'Take a virtual walkaround of our safety-engineered fleet.',
        'order': 2,
    },
    {
        'category': 'success', 'title': 'First-Try Pass Celebration', 'is_video': False,
        'description': 'Sarah celebrating her license achievement after completing the elite course.',
        'order': 3,
    },
    {
        'category': 'bts', 'title': 'Interactive Theory Sessions', 'is_video': False,
        'description': 'Preparing students for hazard perception using state-of-the-art simulators.',
        'order': 4,
    },
    {
        'category': 'vehicles', 'title': 'The J&J Premium Fleet', 'is_video': False,
        'description': 'Maintained to showroom condition for optimal safety and response.',
        'order': 5,
    },
    {
        'category': 'trainers', 'title': 'Defensive Driving Masterclass', 'is_video': True, 'duration': '01:45',
        'description': 'Instructor David explaining emergency response protocols.',
        'order': 6,
    },
]


class Command(BaseCommand):
    help = "Seed the gallery hero and media items (images/videos uploaded later via the admin)"

    def handle(self, *args, **options):
        hero, _ = GalleryHero.objects.update_or_create(
            id=1,
            defaults={
                'label': 'VISUAL ARCHIVE',
                'title': 'Life Behind the Wheel',
                'description': ('Immerse yourself in our world-class training environment. From state-of-the-art '
                                'dual-control vehicles to dedicated professional mentors and triumphant student milestones.'),
                'is_active': True,
            },
        )

        for item in ITEMS:
            defaults = dict(item)
            defaults.pop('category', None)
            defaults['hero'] = hero
            GalleryItem.objects.update_or_create(hero=hero, category=item['category'], title=item['title'], defaults=defaults)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded Gallery hero + {GalleryItem.objects.filter(hero=hero).count()} media items."
        ))