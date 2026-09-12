import re
from collections import Counter
import math

from .models import (HomeBanner, HomeMission, TestimonialSection, Testimonial, Statistic, Course,
                     ProgramHero, WhyChooseReason, AboutPage, AboutPillar, AboutMentor,
                     ContactPage, ContactCard, Faq, ContactInfo, SiteFooter, GalleryHero, GalleryItem)

STOPWORDS = set("""a about after all also am an and any are as at be because been before being both but
by can could did do does done down during each few for from further had has have having he her here hers
herself him himself his how i if in into is it its itself just me more most my myself no nor not now of
off on once only or other our ours ourselves out over own same she should so some such than that the their
theirs them themselves then there these they this those through to too under until up very was we were what
when where which while who whom why with you your yours yourself""".split())


def _clean(text):
    return re.sub(r'[^a-z0-9]+', ' ', (text or '').lower())


def _tokens(text):
    return [t for t in _clean(text).split() if t not in STOPWORDS and len(t) > 1]


def _join(items):
    return ', '.join(str(x) for x in items if x) or ''


def _corpus_docs():
    """Build a list of knowledge docs {title, body, keywords} pulled from the CMS database."""
    docs = []

    # Home banner
    for b in HomeBanner.objects.all():
        docs.append({'title': b.title, 'body': f"{b.subtitle}\n{b.announcement}".strip(), 'keywords': 'home welcome banner announcement'})

    # Programs / courses (high value: prices, durations)
    for p in Course.objects.all():
        tag = p.get_tag_display() or ''
        body = f"{p.short_description or ''}\n{p.description or ''}".strip()
        docs.append({
            'title': p.title,
            'body': body,
            'keywords': f"program course price fee cost duration lessons {tag} SLe {p.price}",
            'meta': f"Program: {p.title}. Duration: {p.duration or 'see details'}. Price: SLe {p.price}.",
        })

    hero = ProgramHero.objects.order_by('-updated_at').first()
    if hero:
        docs.append({'title': 'Programs overview', 'body': f"{hero.title}\n{hero.description}\n{hero.why_description}", 'keywords': 'programs courses pricing options overview'})
        for r in hero.reasons.all():
            docs.append({'title': r.title, 'body': r.description, 'keywords': 'why choose us feature benefit'})

    # About + mission
    about = AboutPage.objects.order_by('-updated_at').first()
    if about:
        docs.append({'title': 'About J & J Driving School', 'body': f"{about.hero_subtitle}\n{about.mission_watermark}\n{about.mission_title}\n{about.mission_description}", 'keywords': 'about who we are mission story'})
        docs.append({'title': about.cta_title, 'body': about.cta_subtitle, 'keywords': 'start begin enroll master road'})
        for pil in about.pillars.all():
            docs.append({'title': pil.title, 'body': pil.description, 'keywords': f'pillar excellence {pil.title}'})
        for m in about.mentors.all():
            docs.append({'title': m.name, 'body': m.role, 'keywords': f'instructor mentor teacher trainer {m.name} {m.role}'.lower()})

    mission = HomeMission.objects.order_by('-updated_at').first()
    if mission:
        docs.append({'title': mission.title, 'body': f"{mission.description}\n{mission.description_2}", 'keywords': 'mission vision approach'})
        docs.append({'title': mission.feature1_title, 'body': mission.feature1_description, 'keywords': 'certified instructors expert license defensive'})
        docs.append({'title': mission.feature2_title, 'body': mission.feature2_description, 'keywords': 'psychology anxiety confidence mindset'})

    # Student success / testimonials
    sec = TestimonialSection.objects.order_by('-updated_at').first()
    if sec:
        docs.append({'title': sec.title, 'body': sec.description, 'keywords': 'success testimonials students graduates results'})
        for t in sec.testimonials.filter(is_active=True):
            docs.append({'title': f"{t.name} — {t.program or 'Student'}", 'body': t.quote, 'keywords': f'testimonial review story student graduate {t.program}'.lower()})

    # Statistics
    stat = Statistic.objects.order_by('-updated_at').first()
    if stat:
        docs.append({'title': 'Our numbers', 'body': f"{stat.first_time_pass_rate}% first-time pass rate, {stat.years_experience} years of experience, {stat.confident_drivers} confident drivers trained, {stat.average_rating} average rating.", 'keywords': 'statistics numbers pass rate rating years drivers'})

    # Contact page (campus, areas, fleet, services, FAQs)
    page = ContactPage.objects.order_by('-updated_at').first()
    if page:
        docs.append({'title': page.campus_title, 'body': f"{page.campus_subtitle}\n{page.campus_description}\nAddress: {page.campus_address_line1}, {page.campus_address_line2}", 'keywords': 'location address campus city street directions walk in'})
        docs.append({'title': page.desk_label, 'body': '\n'.join(l for l in (page.desk_services or '').splitlines() if l.strip()), 'keywords': 'desk services on site'})
        docs.append({'title': page.service_areas_title, 'body': f"{page.service_areas_description}\nAreas: {_join(l for l in (page.service_areas or '').splitlines() if l.strip())}\n{page.service_areas_note}", 'keywords': 'pickup areas location zones neighborhoods cover'})
        docs.append({'title': page.fleet_title, 'body': page.fleet_description, 'keywords': 'fleet cars vehicles dual pedal safety'})
        docs.append({'title': page.cta_title, 'body': f"{page.cta_description}\nCall {page.cta_phone}", 'keywords': 'urgent emergency scheduling road test'})
        for card in page.cards.all():
            docs.append({'title': card.title, 'body': f"{card.description}\n{card.line1} {card.line2}", 'keywords': f'{card.icon} {card.label} {card.title}'.lower()})
        for f in page.faqs.all():
            docs.append({'title': f.question, 'body': f.answer, 'keywords': f'faq question {f.question}', 'faq': True})

    # Standalone contact info
    ci = ContactInfo.objects.order_by('-updated_at').first()
    if ci:
        docs.append({'title': 'Contact information', 'body': f"Address: {ci.address}\nPhone: {ci.phone}\nEmail: {ci.email}\nOpening hours: {ci.opening_hours}", 'keywords': 'contact phone email address hours open'})

    # Footer details (fallback contact/hours)
    footer = SiteFooter.objects.order_by('-updated_at').first()
    if footer:
        docs.append({'title': 'Footer contact', 'body': f"{footer.description}\nPhone: {footer.phone}\nEmail: {footer.email}\nAddress: {footer.address}\nHours: {footer.hours}", 'keywords': 'contact phone email address hours open footer'})

    # Gallery
    ghero = GalleryHero.objects.order_by('-updated_at').first()
    if ghero:
        for item in ghero.items.filter(is_active=True):
            docs.append({'title': item.title, 'body': item.description, 'keywords': f'gallery {item.get_category_display()} {item.title}'.lower()})

    return docs


def _intent(message):
    msg = re.sub(r'[^a-z0-9 ]', ' ', message.lower())
    patterns = {
        'greeting': r'\b(hi|hello|hey|good (morning|afternoon|evening)|howdy)\b',
        'thanks': r'\b(thanks|thank you|thx|appreciate)\b',
        'price': r'\b(price|prices|cost|fee|fees|how much|pay|payment|installment|installments|50|100|150|200|250|300)\b',
        'programs': r'\b(program|course|courses|package|packages|class|classes|lessons|curriculum|syllabus)\b',
        'foundations': r'\bfoundations\b',
        'comprehensive': r'\bcomprehensive\b',
        'refresher': r'\brefresher\b',
        'intensive': r'\bintensive|bootcamp\b',
        'instructor': r'\binstructor\b',
        'schedule': r'\b(book|booking|schedule|appointment|enroll|enrol|register|sign ?up|reserve)\b',
        'permit': r'\blearner|permit\b',
        'roadtest': r'\broad ?test|license|licence|licensing\b',
        'location': r'\b(where|location|located|address|campus|office|near)\b',
        'areas': r'\b(area|areas|neighborhood|neighbourhood|neighborhoods|zone|zones|pickup|pick ?up|door|cover|covered|serve|serving|service near)\b',
        'hours': r'\b(hours|open|opening|close|closing|time|when|schedule hours|weekend|sunday|monday)\b',
        'phone': r'\b(call|phone|number|telephone|contact number|reach)\b',
        'email': r'\b(email|mail|inbox)\b',
        'vehicles': r'\b(car|cars|vehicle|vehicles|fleet|dual|bwm|toyota|manual|automatic|auto)\b',
        'instructors': r'\binstructor|teachers|mentors|trainers|staff|coach\b',
        'rating': r'\b(rating|review|reviews|results|pass ?rate|success)\b',
        'gallery': r'\bgallery|photos|pictures|videos|video\b',
        'bye': r'\b(bye|goodbye|see you|farewell)\b',
        'help': r'\b(help|can you|what can|how do|what do)\b',
    }
    hits = [name for name, pat in patterns.items() if re.search(pat, msg)]
    return hits


def _tfidf_best(query, docs, topk=3):
    q_toks = Counter(_tokens(query))
    if not q_toks:
        return []
    doc_toks = [Counter(_tokens(d.get('body', '')) + _tokens(d.get('title', ''))) for d in docs]
    n = len(docs) or 1

    def df(term):
        return sum(1 for t in doc_toks if t[term] > 0)

    scored = []
    for idx, d in enumerate(docs):
        score = 0.0
        body = (d.get('body', '') or '').lower()
        title = (d.get('title', '') or '').lower()
        for term, tf in q_toks.items():
            if term not in doc_toks[idx]:
                continue
            idf = 1.0 + math.log((1 + n) / (1 + df(term)))
            score += (1 + math.log(1 + doc_toks[idx][term])) * idf
        if query in body:
            score *= 1.6
        if query in title:
            score *= 2.0
        if d.get('faq'):
            score *= 1.15
        if score > 0:
            scored.append((score, d))
    scored.sort(key=lambda x: x[0], reverse=True)
    return scored[:topk]


def _currency():
    return 'SLe'


def _reply_for_intents(message, intents):
    price = False
    budget = re.search(r'(\d+(?:\.\d+)?)\s*(?:mon|sle|leone|lions)?', re.sub(r'[^a-z0-9 .]', ' ', message.lower()))
    low_budget = None
    if budget:
        low_budget = int(float(budget.group(1)))
        price = True

    intro = "Here's what I found for you:\n"
    lines = []
    chips = []

    programs = list(Course.objects.filter(is_active=True).order_by('price'))

    if 'greeting' in intents:
        return {
            'reply': "Hello! Welcome to **J & J Driving School**.\nI'm your virtual assistant, trained on everything on our site. Ask me about our programs, prices, locations, service areas, or anything else — or tap one of the suggestions below.",
            'chips': ["What programs do you offer?", "How much does it cost?", "Where are you located?", "Book a lesson"],
        }

    if 'thanks' in intents:
        return {'reply': "You're welcome! Glad I could help. Is there anything else you'd like to know?", 'chips': chips}

    if 'bye' in intents:
        return {'reply': "Drive safe, and see you on the road! If you need anything else, just say hi.", 'chips': []}

    def speak(s):
        lines.append(s)

    if 'price' in intents or low_budget is not None:
        price = True
        speak(f"**Our programs and pricing** (all fees in {_currency()}):")
        for p in programs:
            speak(f"* **{p.title}** — {_currency()} **{p.price}** ({p.duration or 'see course page'})")
            if p.short_description:
                speak(f"  {p.short_description}")
        speak("\nThe tag on each card in **Programs** (Best, Popular, Beginner, Intensive) shows who it's ideal for.")
        chips = ['Which is best for a beginner?', 'Do you offer payment plans?', 'Book a lesson']

    elif 'programs' in intents:
        speak("We offer these driver education programs:")
        for p in programs:
            speak(f"* **{p.title}** — {_currency()} **{p.price}** ({p.duration or 'details on course page'})\n  {p.short_description or p.description[:120]}")
        speak("\nNeed a full breakdown with prices? Ask me **\"How much does it cost?\"**")
        chips = ['How much does it cost?', 'Which is best for a beginner?', 'Book a lesson']

    elif 'foundations' in intents:
        p = next((x for x in programs if 'foundation' in x.title.lower()), None)
        speak(f"**{p.title}**" if p else "**Foundations Program**")
        speak(f"* Duration: {p.duration or 'see course page'}" if p else "* Our entry-level course for brand-new drivers")
        if p and p.price: speak(f"* Price: {_currency()} **{p.price}**")
        speak((p.description if p else "Our Foundations Program is designed for first-time drivers who want to build confidence and master the basics.") )
        chips = ['How much does it cost?', 'Book a lesson']

    elif 'comprehensive' in intents:
        p = next((x for x in programs if 'comprehensive' in x.title.lower() or 'mastery' in x.title.lower()), None)
        speak(f"**{p.title}**" if p else "**Comprehensive Mastery**")
        if p and p.duration: speak(f"* Duration: {p.duration}")
        if p and p.price: speak(f"* Price: {_currency()} **{p.price}**")
        speak((p.description if p else "Our flagship all-round program — theory and practical until you're test-ready."))
        chips = ['How much does it cost?', 'Book a lesson']

    elif 'refresher' in intents:
        p = next((x for x in programs if 'refresher' in x.title.lower()), None)
        speak(f"**{p.title}**" if p else "**Refresher Course**")
        if p and p.duration: speak(f"* Duration: {p.duration}")
        if p and p.price: speak(f"* Price: {_currency()} **{p.price}**")
        speak(p.description if p else "A short brush-up program for licensed drivers who want to sharpen their skills.")
        chips = ['Do you offer payment plans?', 'Book a lesson']

    elif 'intensive' in intents:
        p = next((x for x in programs if 'intensive' in x.title.lower() or 'bootcamp' in x.title.lower()), None)
        speak(f"**{p.title}**" if p else "**Intensive Bootcamp**")
        if p and p.duration: speak(f"* Duration: {p.duration}")
        if p and p.price: speak(f"* Price: {_currency()} **{p.price}**")
        speak(p.description if p else "A fast-track program for quick completion, ideal when you need your license soon.")
        chips = ['How much does it cost?', 'Book a lesson']

    elif 'schedule' in intents:
        speak("Great — let's get you behind the wheel! To book a lesson or schedule a consultation:")
        speak("* Use the **contact form** on our Contact page (instant response), or")
        speak(f"* Call us at **{_phone()}** during opening hours.")
        speak("\nYou can also ask about door-to-door pickup in your area.")
        chips = ['What programs do you offer?', 'Do you cover my area?']

    elif 'location' in intents or 'address' in intents:
        page = ContactPage.objects.order_by('-updated_at').first()
        if page:
            speak(f"**{page.campus_title or 'Our campus'}** — {page.campus_subtitle or ''}".strip())
            speak(f"{page.campus_address_line1}, {page.campus_address_line2}".strip())
            if page.campus_description:
                speak(page.campus_description)
        else:
            ci = ContactInfo.objects.order_by('-updated_at').first()
            if ci: speak(f"We're located at: **{ci.address}**")
        speak("\nWe do **door-to-door pickup** across our service areas.")
        chips = ['Do you cover my area?', "What are your opening hours?"]

    elif 'hours' in intents:
        speak(f"**Opening hours:** {_hours()}")
        speak("Walk-ins are welcome at our campus during opening hours.")
        chips = ['Where are you located?', 'Book a lesson']

    elif 'phone' in intents:
        speak(f"You can reach us by phone at **{_phone()}**.")
        speak(f"Email: **{_email()}**.")
        chips = ['What are your opening hours?', 'Where are you located?']

    elif 'email' in intents:
        speak(f"Our email address is **{_email()}**. We respond quickly on business days.")
        chips = ['Book a lesson', 'What are your opening hours?']

    elif 'areas' in intents:
        page = ContactPage.objects.order_by('-updated_at').first()
        areas = [l.strip() for l in (page.service_areas or '').splitlines() if l.strip()] if page else []
        if areas:
            speak(f"**{page.service_areas_title or 'Door-to-Door Pickup'}**")
            if page.service_areas_description:
                speak(page.service_areas_description)
            speak("* " + '\n* '.join(areas))
            if page.service_areas_note:
                speak(page.service_areas_note)
        else:
            speak("We offer **door-to-door pickup**. Ask us if your neighborhood is covered!")
        chips = ['Book a lesson', 'Where are you located?']

    elif 'permit' in intents:
        speak("A **learner's permit** is the first step with us. On our contact form you can tell us you already have an active permit.")
        speak("Our team will confirm the right program and any requirements before you start.")
        chips = ['What programs do you offer?', 'Which is best for a beginner?']

    elif 'roadtest' in intents:
        stat = Statistic.objects.order_by('-updated_at').first()
        speak("We prepare you fully for your road test — theory, practice, and mock tests until you're confident.")
        if stat:
            speak(f"* **{stat.first_time_pass_rate}%** first-time pass rate")
            speak(f"* **{stat.years_experience}** years of experience")
        speak("\nNeed a test this week? Our **Immediate Assistance** team can help — call us.")
        chips = ['Book a lesson', 'Do you cover my area?']

    elif 'vehicles' in intents:
        page = ContactPage.objects.order_by('-updated_at').first()
        if page:
            speak(f"**{page.fleet_title or 'Dual-Pedal Safety Fleet'}**")
            if page.fleet_description:
                speak(page.fleet_description)
        else:
            speak("We train in a **dual-pedal safety fleet** — brand-new, instructor-controlled vehicles.")
        speak("\nYou'll see the actual trainers and vehicles in our Gallery.")
        chips = ['What programs do you offer?', 'Do you cover my area?']

    elif 'instructors' in intents:
        about = AboutPage.objects.order_by('-updated_at').first()
        if about and about.mentors.exists():
            speak(f"**{about.mentors_title or 'The Mentors'}**")
            for m in about.mentors.filter(is_active=True):
                speak(f"* **{m.name}** — {m.role or 'Driving instructor'}")
        else:
            speak("All our instructors are certified, state-licensed professionals with advanced defensive-driving credentials.")
        chips = ['How much does it cost?', 'Book a lesson']

    elif 'rating' in intents or 'pass' in intents:
        stat = Statistic.objects.order_by('-updated_at').first()
        if stat:
            speak(f"We're proud of our track record:")
            speak(f"* **{stat.first_time_pass_rate}%** first-time pass rate")
            speak(f"* **{stat.average_rating}** average rating")
            speak(f"* **{stat.confident_drivers}** confident drivers trained")
        speak("\nRead real graduate stories on our **Student Success** section.")
        chips = ['What programs do you offer?', 'Where are you located?']

    if lines:
        return {'reply': intro + '\n'.join(lines), 'chips': chips}

    return None


def _phone():
    page = ContactPage.objects.order_by('-updated_at').first()
    if page and page.call_btn_phone:
        return page.call_btn_phone
    footer = SiteFooter.objects.order_by('-updated_at').first()
    if footer and footer.phone:
        return footer.phone
    ci = ContactInfo.objects.order_by('-updated_at').first()
    return ci.phone if ci and ci.phone else '1-800-DRIVE-JJ'


def _email():
    footer = SiteFooter.objects.order_by('-updated_at').first()
    if footer and footer.email:
        return footer.email
    ci = ContactInfo.objects.order_by('-updated_at').first()
    return ci.email if ci and ci.email else 'info@jjdrivingschool.com'


def _hours():
    footer = SiteFooter.objects.order_by('-updated_at').first()
    if footer and footer.hours:
        return footer.hours
    ci = ContactInfo.objects.order_by('-updated_at').first()
    return ci.opening_hours if ci and ci.opening_hours else 'Mon–Sat: 8 AM – 7 PM, Sun: 9 AM – 4 PM'


def answer(message):
    message = (message or '').strip()
    if not message:
        return {'reply': "Please type a question — for example, **\"How much do lessons cost?\"** or **\"Where are you located?\"**", 'chips': ["What programs do you offer?", "Where are you located?"]}

    intents = _intent(message)
    if intents:
        handled = _reply_for_intents(message, intents)
        if handled:
            return handled

    # Retrieval over the database corpus
    docs = _corpus_docs()
    bests = _tfidf_best(message, docs)
    reply_lines = []
    if bests:
        used = set()
        for _score, d in bests:
            if d['title'] in used:
                continue
            used.add(d['title'])
            meta = d.get('meta')
            body = (d.get('body') or '').strip()
            if meta and len(meta) > len(body or ''):
                body = meta
            reply_lines.append(f"**{d['title']}**\n{body}" if body else f"**{d['title']}**")
        return {
            'reply': "Here's what I found from our site:\n" + '\n\n'.join(reply_lines[:3]),
            'chips': ["How much does it cost?", "Where are you located?", "Book a lesson"],
        }

    return {
        'reply': "I couldn't find a direct match in our database. Here are some things I can help with:\n* Our programs and exact prices\n* Locations and door-to-door pickup areas\n* Opening hours and contact details\n* Booking a lesson\nTry one of these, or ask in a different way.",
        'chips': ["What programs do you offer?", "How much does it cost?", "Where are you located?", "Book a lesson"],
    }