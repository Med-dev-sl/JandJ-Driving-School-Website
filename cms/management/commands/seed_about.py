from django.core.management.base import BaseCommand
from cms.models import AboutPage, AboutPillar, AboutMentor

MISSION_DESC = ("We believe driving is not merely a mechanical skill, but a responsibility demanding acute awareness, technical proficiency, and unwavering confidence. "
                "Our sophisticated instructional methodology strips away anxiety, replacing it with structured, expert-led guidance.")

MENTORS_DESC = ("Every instructor undergoes rigorous advanced certification. They are chosen not just for their driving record, "
                "but for their ability to communicate complex concepts with calm clarity.")

CTA_SUB = "Join the thousands of confident drivers who started their journey with J&J."

class Command(BaseCommand):
    help = "Seed the About page hero, mission, pillars, mentors and CTA content"

    def handle(self, *args, **options):
        page, _ = AboutPage.objects.update_or_create(
            id=1,
            defaults={
                'hero_title': 'About J & J Driving School',
                'hero_subtitle': 'Building confident, responsible drivers through expert-led, modern driving education.',
                'mission_watermark': 'MISSION',
                'mission_title': 'Cultivating the Modern Driver.',
                'mission_description': MISSION_DESC,
                'mission_stat1_value': '10k+',
                'mission_stat1_label': 'Graduates',
                'mission_stat2_value': '100%',
                'mission_stat2_label': 'Certified',
                'pillars_label': 'Our Pillars',
                'pillars_title': 'The Foundation of Excellence',
                'mentors_title': 'The Mentors',
                'mentors_description': MENTORS_DESC,
                'mentors_button_text': 'View All Profiles',
                'cta_title': 'Ready to master the road?',
                'cta_subtitle': CTA_SUB,
                'cta_primary_text': 'Explore Courses',
                'cta_secondary_text': 'Book Assessment',
            },
        )

        pillars = [
            {'icon': 'shield', 'title': 'Uncompromising Safety', 'description': 'Safety is embedded into our DNA. From defensive driving techniques to advanced hazard perception, we build reflexes that protect lives.', 'order': 1},
            {'icon': 'tune', 'title': 'Technical Precision', 'description': 'Mastery lies in the details. We focus on smooth acceleration, precise braking, and exact spatial awareness for total vehicle control.', 'order': 2},
            {'icon': 'psychology', 'title': 'Assured Confidence', 'description': 'We transform anxiety into assurance. Our mentors use psychological reinforcement to ensure you command the road, not the other way around.', 'order': 3},
        ]
        for p in pillars:
            p['page'] = page
            AboutPillar.objects.update_or_create(page=page, title=p['title'], defaults=p)

        mentors = [
            {'name': 'Jonathan Vance', 'role': '15 Years Experience • Defensive Driving Specialist', 'badge': 'Lead Instructor', 'order': 1},
            {'name': 'Sarah Lin', 'role': '8 Years Experience • Anxiety Reduction Expert', 'badge': '', 'order': 2},
            {'name': 'Marcus Thorne', 'role': '12 Years Experience • Advanced Maneuvers', 'badge': '', 'order': 3},
            {'name': 'Elena Rostova', 'role': '5 Years Experience • Highway Navigation', 'badge': '', 'order': 4},
        ]
        for m in mentors:
            m['page'] = page
            AboutMentor.objects.update_or_create(page=page, name=m['name'], defaults=m)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded About page with {AboutPillar.objects.count()} pillars and {AboutMentor.objects.count()} mentors."
        ))