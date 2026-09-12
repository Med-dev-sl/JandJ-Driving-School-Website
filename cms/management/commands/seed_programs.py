from django.core.management.base import BaseCommand
from cms.models import Course, ProgramHero, WhyChooseReason

class Command(BaseCommand):
    help = "Seed demo programs and hero content for the Programs page"

    def handle(self, *args, **options):
        ProgramHero.objects.update_or_create(
            id=1,
            defaults={
                'title': 'Our Programs',
                'description': 'Flexible courses for every driver, from first-timers to refreshers. Learn at your own pace with professional instructors.',
                'why_title': 'Why Choose Us',
                'why_description': 'We pair expert instructors, modern cars, and flexible scheduling so every student drives with confidence.',
            },
        )

        reasons = [
            {'icon': 'verified', 'title': 'Certified Instructors', 'description': 'Patient, DVSA-approved instructors who tailor every lesson to your learning style.', 'order': 1},
            {'icon': 'speed', 'title': '98% Pass Rate', 'description': 'Proven exam preparation with mock tests and structured lesson plans.', 'order': 2},
            {'icon': 'schedule', 'title': 'Flexible Scheduling', 'description': 'Book morning, evening, or weekend lessons that fit around your life.', 'order': 3},
            {'icon': 'directions_car', 'title': 'Modern Fleet', 'description': 'Clean, recently serviced vehicles with dual controls for your safety.', 'order': 4},
        ]
        for r in reasons:
            r['hero'] = ProgramHero.objects.get(id=1)
            WhyChooseReason.objects.update_or_create(hero=r['hero'], title=r['title'], defaults=r)

        programs = [
            {
                'title': 'Beginner Driver Course',
                'slug': 'beginner-driver-course',
                'description': 'A complete introduction to driving. Covers vehicle controls, road rules, urban driving, and parking, followed by supervised practical lessons.',
                'short_description': 'Start from zero with vehicle controls, road rules and supervised town driving.',
                'duration': '6 lessons',
                'price': '999.00',
                'tag': 'beginner',
            },
            {
                'title': 'Standard Program',
                'slug': 'standard-program',
                'description': 'Our most popular package. Ten structured lessons combining theory, behind-the-wheel practice, and exam preparation with a dedicated instructor.',
                'short_description': 'Ten structured lessons plus full test preparation with a dedicated instructor.',
                'duration': '10 lessons',
                'price': '1550.00',
                'tag': 'popular',
            },
            {
                'title': 'Pass Guarantee Bundle',
                'slug': 'pass-guarantee-bundle',
                'description': 'All-inclusive intensive package with unlimited retake support until you pass. Includes mock tests, low-traffic and highway practice, and priority booking.',
                'short_description': 'Intensive support with mock tests and free retakes until you pass.',
                'duration': '16 lessons',
                'price': '2495.00',
                'tag': 'best',
            },
            {
                'title': 'Automatic Transmission',
                'slug': 'automatic-transmission',
                'description': 'Learn on a modern automatic vehicle. Ideal if you prefer simpler gear control and more focus on traffic awareness and road safety.',
                'short_description': 'Modern automatic vehicles with a focus on traffic awareness and safety.',
                'duration': '8 lessons',
                'price': '1200.00',
                'tag': 'popular',
            },
            {
                'title': 'Refresher Course',
                'slug': 'refresher-course',
                'description': 'For experienced drivers returning to the wheel after a break. Rebuild confidence, correct bad habits, and refresh current road rules.',
                'short_description': 'Rebuild skills and confidence with a focus on correcting old habits.',
                'duration': '3 lessons',
                'price': '500.00',
                'tag': 'refresher',
            },
            {
                'title': 'Intensive Crash Course',
                'slug': 'intensive-crash-course',
                'description': 'Fast-track your license over consecutive days. Ideal for students on a deadline, with daily driving sessions and exam booking included.',
                'short_description': 'Fast-track daily sessions with exam booking included.',
                'duration': '2 weeks',
                'price': '3299.00',
                'tag': 'intensive',
            },
        ]

        for p in programs:
            Course.objects.update_or_create(slug=p['slug'], defaults=p)

        self.stdout.write(self.style.SUCCESS(f"Seeded {Course.objects.count()} programs, 1 hero and {WhyChooseReason.objects.count()} reasons."))