from django.core.management.base import BaseCommand
from cms.models import ContactPage, ContactCard, Faq

CARDS = [
    {'icon': 'call', 'label': 'HOTLINE', 'title': 'Phone Inquiries',
     'description': 'Direct learner support & road dispatch line.',
     'line1': '1-800-DRIVE-JJ', 'line2': '(718) 555-0198', 'order': 1},
    {'icon': 'mail', 'label': '< 2HR REPLY', 'title': 'Email Inquiries',
     'description': 'Syllabus details, records & receipts.',
     'line1': 'info@jjdrivingschool.com', 'line2': 'intake@jjdrivingschool.com', 'order': 2},
    {'icon': 'location_on', 'label': 'BAY RIDGE HQ', 'title': 'Main Campus',
     'description': 'Dual-control fleet dispatch & desk.',
     'line1': '7420 Ridge Blvd, Suite 4B', 'line2': 'Brooklyn, NY 11209', 'order': 3},
    {'icon': 'schedule', 'label': '7 DAYS ACTIVE', 'title': 'Working Hours',
     'description': 'Behind-the-wheel & office intake.',
     'line1': 'Mon–Sat: 8:00 AM – 7:00 PM', 'line2': 'Sunday: 9:00 AM – 4:00 PM', 'order': 4},
]

DESK_SERVICES = [
    'Walk-in permit verification & instant MV-278 certificate issuance',
    'Dual-control training fleet inspection & student vehicle seat adjustment',
    'Credit, debit, Apple Pay & cash tuition receipt desk',
    'Complimentary DMV mock eye exam & learner test practice manuals',
]

SERVICE_AREAS = [
    'Bay Ridge', 'Sunset Park', 'Bensonhurst', 'Dyker Heights',
    'Coney Island', 'Park Slope', 'Downtown Brooklyn',
]

FAQS = [
    ('What documents do I need to bring to my first behind-the-wheel lesson?',
     'You must carry your original, physical NYS Learner Permit (plastic card or interim paper DMV receipt with official photo ID). Digital photos on a smartphone are not accepted by NYS DMV regulations during instructional driving.'),
    ('How do I obtain the MV-278 5-Hour Pre-Licensing certificate?',
     'We hold the mandatory 5-hour pre-licensing class weekly via live interactive Zoom and in our Bay Ridge lecture classroom. Once completed, your official MV-278 certificate is issued same-day for your road test scheduling.'),
    ('Do you provide dual-control vehicles for the official DMV Road Test?',
     'Yes! Our Road Test Escort Package includes pre-test warmup driving, student transport to the designated DMV test site (Red Hook, Coney Island, Staten Island, etc.), and the use of our licensed dual-brake vehicle for your examination.'),
    ('What is your lesson cancellation or rescheduling policy?',
     'We require at least 24 hours advance notice to cancel or reschedule a behind-the-wheel session without penalty. This gives our dispatch coordinators enough notice to allocate vehicle slots to waiting students.'),
    ('Can I request a specific instructor or automatic transmission vehicle?',
     'Absolutely. When booking, let us know your language preference (English, Spanish, Arabic, Cantonese) or if you prefer female or male instruction. Our primary fleet consists of modern dual-control automatic sedans and compact SUVs.'),
    ('Do you provide residential home pick-up and drop-off?',
     'Yes, door-to-door service is included for all multi-lesson packages throughout our South and Central Brooklyn service boundaries. You can start directly from your home, school campus, or workplace.'),
]

class Command(BaseCommand):
    help = "Seed the contact page hero, cards, campus, desk services, FAQ and CTA content"

    def handle(self, *args, **options):
        page, _ = ContactPage.objects.update_or_create(
            id=1,
            defaults={
                'hero_title': 'Get in Touch with J & J Driving School',
                'hero_subtitle': ('Have questions about our NYS-certified driving programs, road test scheduling, '
                                  '5-hour pre-licensing classes, or instructor packages? Our Bay Ridge student '
                                  'advisors are here to help you get road ready.'),
                'call_btn_text': 'Call 1-800-DRIVE-JJ',
                'call_btn_phone': '1-800-DRIVE-JJ',
                'consult_btn_text': 'Book Consultation',
                'form_label': 'INSTANT RESPONSE INTAKE',
                'form_title': 'Send an Inquiry or Schedule a Consultation',
                'form_description': ('Fill out the form below and an enrollment coordinator will get back to you '
                                     'promptly with available test dates and package pricing.'),
                'form_privacy': ('We respect your privacy. No spam. Instant confirmation receipt sent to your email.'),
                'program_options': (
                    'Foundations Program\nComprehensive Mastery\nRefresher Course\n'
                    'Intensive Bootcamp\nInstructor Package\nNot Sure Yet'
                ),
                'campus_label': 'MAIN CAMPUS & DISPATCH',
                'campus_title': 'Walk-ins Welcome',
                'campus_subtitle': 'Brooklyn Operational Center',
                'campus_description': ('Corner of 74th & Ridge Boulevard. Subways: R train at Bay Ridge Ave (3 blocks).'),
                'campus_address_line1': '7420 Ridge Blvd',
                'campus_address_line2': 'Brooklyn, NY 11209',
                'campus_directions_text': 'Get Directions',
                'campus_map_url': '',
                'desk_label': 'DESK SERVICES AVAILABLE ON-SITE',
                'desk_services': '\n'.join(DESK_SERVICES),
                'service_areas_title': 'Door-to-Door Pickup',
                'service_areas_description': ('We provide complimentary instructor home or high school pickup in the '
                                              'following NYC neighborhoods:'),
                'service_areas': '\n'.join(SERVICE_AREAS),
                'service_areas_note': '+ Surrounding NYC Zones',
                'fleet_title': 'Dual-Pedal Safety Fleet',
                'fleet_description': ('Every training car is fully equipped with passenger dual brakes, real-time '
                                      'telemetry, and certified DMV safety sensors.'),
                'faq_label': 'NEED QUICK CLARIFICATION?',
                'faq_title': 'Frequently Asked Questions',
                'faq_description': 'Clear answers on documents, DMV policies, MV-278 certificates, and training vehicles.',
                'cta_label': 'IMMEDIATE ASSISTANCE',
                'cta_title': 'Have an urgent scheduling request or road test this week?',
                'cta_description': ('Connect directly with our senior road dispatch coordinator on duty for expedited '
                                    'test slot reservations.'),
                'cta_phone': '1-800-DRIVE-JJ',
                'cta_map_text': 'Directions to Campus',
                'is_active': True,
            },
        )

        for card in CARDS:
            card['page'] = page
            ContactCard.objects.update_or_create(page=page, title=card['title'], defaults=card)

        for i, (question, answer) in enumerate(FAQS, start=1):
            Faq.objects.update_or_create(page=page, question=question, defaults={'answer': answer, 'order': i})

        self.stdout.write(self.style.SUCCESS(
            f"Seeded Contact page with {ContactCard.objects.filter(page=page).count()} cards and "
            f"{Faq.objects.filter(page=page).count()} FAQs."
        ))