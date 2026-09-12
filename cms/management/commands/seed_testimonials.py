from django.core.management.base import BaseCommand
from cms.models import TestimonialSection, Testimonial

DATA = [
    {
        'name': 'Jessica Davis',
        'program': 'Comprehensive Mastery Graduate',
        'quote': ("I was terrified of driving on the highway. J & J's patient instructors and "
                  "psychology-focused training completely changed my mindset. Passed on my first try!"),
    },
    {
        'name': 'Michael Smith',
        'program': 'Foundations Program Graduate',
        'quote': ("The best driving school in the city. The instructors are incredibly knowledgeable "
                  "and professional. Worth every single penny."),
    },
    {
        'name': 'Amanda Rodriguez',
        'program': 'Comprehensive Mastery Graduate',
        'quote': ("From nervous wreck to confident driver in 20 hours. The defensive driving "
                  "techniques taught here are priceless. Highly recommended!"),
    },
]

class Command(BaseCommand):
    help = "Seed the Student Success testimonials section"

    def handle(self, *args, **options):
        section, _ = TestimonialSection.objects.update_or_create(
            id=1,
            defaults={
                'label': 'STUDENT SUCCESS',
                'title': 'Stories from Our Graduates',
                'description': ("Hear how our expert training and psychological support helped our "
                                "students conquer driving anxiety and pass with flying colors."),
                'is_active': True,
            },
        )

        for i, item in enumerate(DATA, start=1):
            item['section'] = section
            item['order'] = i
            Testimonial.objects.update_or_create(section=section, name=item['name'], defaults=item)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded Student Success section with {Testimonial.objects.filter(section=section).count()} testimonials."
        ))