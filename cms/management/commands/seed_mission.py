from django.core.management.base import BaseCommand
from cms.models import HomeMission

DESCRIPTION_1 = (
    "At J & J Driving School, we believe that driving is more than just operating a vehicle—"
    "it's about cultivating a mindset of safety, awareness, and precision. Founded on the "
    "principles of excellence and integrity, our mission is to elevate the standard of "
    "driving education in our community."
)

DESCRIPTION_2 = (
    "We don't just teach you to pass a test; we equip you with the advanced skills and "
    "defensive driving techniques necessary for a lifetime of confident, accident-free "
    "driving. Our curriculum is constantly updated to reflect modern road dynamics and "
    "vehicle technologies."
)

class Command(BaseCommand):
    help = "Seed the landing page mission section (Our Mission)"

    def handle(self, *args, **options):
        HomeMission.objects.update_or_create(
            id=1,
            defaults={
                'label': 'OUR MISSION',
                'title': 'Redefining Driver Education.',
                'description': DESCRIPTION_1,
                'description_2': DESCRIPTION_2,
                'feature1_icon': 'verified',
                'feature1_title': 'Certified Instructors',
                'feature1_description': 'State-licensed experts with advanced defensive driving credentials.',
                'feature2_icon': 'psychology',
                'feature2_title': 'Focus on Psychology',
                'feature2_description': 'We address driving anxiety and build cognitive resilience.',
                'is_active': True,
            },
        )
        self.stdout.write(self.style.SUCCESS("Seeded Home Mission section."))