from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
import json
from .models import (HomeBanner, HomeMission, TestimonialSection, Testimonial, Statistic, Course, ProgramHero,
                     WhyChooseReason, AboutPage, AboutPillar, AboutMentor, ContactPage, ContactCard, Faq, ContactInquiry,
                     SiteFooter, FooterLink, FooterSocial, GalleryHero, GalleryItem)
from .chat import answer as chatbot_answer

def _origin_allowed(origin, patterns):
    if not origin:
        return False
    for pat in patterns:
        pat = pat.strip()
        if not pat:
            continue
        if '*' in pat:
            # handle wildcard like https://*.vercel.app
            # convert to suffix check
            suffix = pat.replace('https://*', '').replace('http://*', '').replace('*', '')
            if origin.endswith(suffix):
                return True
            # also handle https://*.vercel.app matching https://www.jandjdrivingschool.org? no, that's separate
        elif origin == pat:
            return True
    # also allow known suffixes even if not in list (for preview deploys)
    if origin.endswith('.vercel.app') or origin.endswith('.onrender.com') or 'jandjdrivingschool.org' in origin or origin in ('https://www.jandjdrivingschool.org', 'https://jandjdrivingschool.org'):
        return True
    return False

def _cors_headers(request):
    origin = request.headers.get('Origin', '')
    allowed = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
    if not origin:
        return allowed[0] if allowed else '*'
    if origin in allowed or _origin_allowed(origin, allowed):
        return origin
    # allow vercel/onrender/custom domain even if not explicitly listed
    if _origin_allowed(origin, allowed):
        return origin
    # fallback: if we have allowed list, return first, else * (but never return wildcard pattern like https://*.vercel.app)
    for pat in allowed:
        if '*' not in pat:
            return pat
    return origin if origin else '*'

def _add_cors(resp, request):
    origin = _cors_headers(request)
    # never return a wildcard pattern as header value
    if '*' in origin and origin != '*':
        origin = request.headers.get('Origin', '') or '*'
    resp['Access-Control-Allow-Origin'] = origin
    resp['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    resp['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-CSRFToken, X-Requested-With'
    resp['Access-Control-Allow-Credentials'] = 'true'
    resp['Vary'] = 'Origin'
    return resp

@csrf_exempt
def home_banner_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    banner = HomeBanner.objects.filter(is_active=True).order_by('-updated_at').first()
    if not banner:
        banner = HomeBanner.objects.order_by('-updated_at').first()
    if not banner:
        data = {'title': 'Welcome to J & J Driving School', 'subtitle': 'Your trusted partner in safe and professional driving education.', 'image': None, 'announcement': ''}
    else:
        image_url = request.build_absolute_uri(banner.image.url) if banner.image else None
        data = {'title': banner.title, 'subtitle': banner.subtitle, 'image': image_url, 'announcement': banner.announcement}
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def statistics_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    stat = Statistic.objects.order_by('-updated_at').first()
    if not stat:
        stat = Statistic(first_time_pass_rate=98, years_experience=15, confident_drivers=5000, average_rating=5.0)
    data = {
        'first_time_pass_rate': stat.first_time_pass_rate,
        'years_experience': stat.years_experience,
        'confident_drivers': stat.confident_drivers,
        'confident_drivers_display': f"{stat.confident_drivers//1000}k+" if stat.confident_drivers >= 1000 else str(stat.confident_drivers),
        'average_rating': float(stat.average_rating),
    }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def about_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    page = AboutPage.objects.filter(is_active=True).order_by('-updated_at').first()
    pages = AboutPage.objects.order_by('-updated_at').first()
    page = page or pages
    pillars = AboutPillar.objects.filter(page=page).order_by('order') if page else AboutPillar.objects.none()
    mentors = AboutMentor.objects.filter(page=page, is_active=True).order_by('order') if page else AboutMentor.objects.none()

    def url_or_none(field):
        return request.build_absolute_uri(field.url) if field else None

    if page:
        data = {
            'hero': {
                'title': page.hero_title,
                'subtitle': page.hero_subtitle,
                'image': url_or_none(page.hero_image),
            },
            'mission': {
                'watermark': page.mission_watermark,
                'title': page.mission_title,
                'description': page.mission_description,
                'image': url_or_none(page.mission_image),
                'stat1_value': page.mission_stat1_value,
                'stat1_label': page.mission_stat1_label,
                'stat2_value': page.mission_stat2_value,
                'stat2_label': page.mission_stat2_label,
            },
            'pillars': {
                'label': page.pillars_label,
                'title': page.pillars_title,
                'items': [
                    {'id': p.id, 'icon': p.icon, 'title': p.title, 'description': p.description}
                    for p in pillars
                ],
            },
            'mentors': {
                'title': page.mentors_title,
                'description': page.mentors_description,
                'button_text': page.mentors_button_text,
                'items': [
                    {
                        'id': m.id,
                        'name': m.name,
                        'role': m.role,
                        'badge': m.badge,
                        'photo': url_or_none(m.photo),
                    }
                    for m in mentors
                ],
            },
            'cta': {
                'title': page.cta_title,
                'subtitle': page.cta_subtitle,
                'primary_text': page.cta_primary_text,
                'secondary_text': page.cta_secondary_text,
            },
        }
    else:
        hero = AboutPage(hero_title='About J & J Driving School', hero_subtitle='')
        data = {
            'hero': {'title': hero.hero_title, 'subtitle': '', 'image': None},
            'mission': None, 'pillars': {'label': '', 'title': '', 'items': []},
            'mentors': {'title': '', 'description': '', 'button_text': '', 'items': []},
            'cta': {'title': '', 'subtitle': '', 'primary_text': '', 'secondary_text': ''},
        }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def mission_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    obj = HomeMission.objects.filter(is_active=True).order_by('-updated_at').first()
    objs = HomeMission.objects.order_by('-updated_at').first()
    obj = obj or objs
    if not obj:
        data = {
            'label': 'OUR MISSION',
            'title': 'Redefining Driver Education.',
            'description': '',
            'description_2': '',
            'image': None,
            'image_alt': '',
            'features': [],
        }
    else:
        data = {
            'label': obj.label,
            'title': obj.title,
            'description': obj.description,
            'description_2': obj.description_2,
            'image': request.build_absolute_uri(obj.image.url) if obj.image else None,
            'image_alt': obj.image_alt,
            'features': [
                {'icon': obj.feature1_icon, 'title': obj.feature1_title, 'description': obj.feature1_description},
                {'icon': obj.feature2_icon, 'title': obj.feature2_title, 'description': obj.feature2_description},
            ],
        }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

def _split_lines(field):
    return [line.strip() for line in (field or '').splitlines() if line.strip()]

def initials_from_name(name):
    parts = [p for p in name.strip().split()]
    return ''.join(p[0].upper() for p in parts[:2]) or '??'

@csrf_exempt
def contact_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    page = ContactPage.objects.filter(is_active=True).order_by('-updated_at').first()
    pages = ContactPage.objects.order_by('-updated_at').first()
    page = page or pages
    cards = ContactCard.objects.filter(page=page).order_by('order') if page else ContactCard.objects.none()
    faqs = Faq.objects.filter(page=page).order_by('order') if page else Faq.objects.none()

    def url_or_none(field):
        return request.build_absolute_uri(field.url) if field else None

    if page:
        data = {
            'hero': {
                'title': page.hero_title,
                'subtitle': page.hero_subtitle,
                'image': url_or_none(page.hero_image),
                'call_btn_text': page.call_btn_text,
                'call_btn_phone': page.call_btn_phone,
                'consult_btn_text': page.consult_btn_text,
            },
            'form': {
                'label': page.form_label,
                'title': page.form_title,
                'description': page.form_description,
                'privacy': page.form_privacy,
                'program_options': _split_lines(page.program_options) or ['Foundations Program'],
            },
            'cards': [
                {'id': c.id, 'icon': c.icon, 'label': c.label, 'title': c.title,
                 'description': c.description, 'line1': c.line1, 'line2': c.line2}
                for c in cards
            ],
            'campus': {
                'label': page.campus_label,
                'title': page.campus_title,
                'subtitle': page.campus_subtitle,
                'description': page.campus_description,
                'address_line1': page.campus_address_line1,
                'address_line2': page.campus_address_line2,
                'directions_text': page.campus_directions_text,
                'map_url': page.campus_map_url,
            },
            'desk': {
                'label': page.desk_label,
                'services': _split_lines(page.desk_services),
            },
            'service_areas': {
                'title': page.service_areas_title,
                'description': page.service_areas_description,
                'areas': _split_lines(page.service_areas),
                'note': page.service_areas_note,
            },
            'fleet': {
                'title': page.fleet_title,
                'description': page.fleet_description,
            },
            'faq': {
                'label': page.faq_label,
                'title': page.faq_title,
                'description': page.faq_description,
                'items': [
                    {'id': f.id, 'question': f.question, 'answer': f.answer}
                    for f in faqs
                ],
            },
            'cta': {
                'label': page.cta_label,
                'title': page.cta_title,
                'description': page.cta_description,
                'phone': page.cta_phone,
                'map_text': page.cta_map_text,
            },
        }
    else:
        data = {
            'hero': {'title': 'Get in Touch with J & J Driving School', 'subtitle': '', 'image': None,
                     'call_btn_text': 'Call 1-800-DRIVE-JJ', 'call_btn_phone': '1-800-DRIVE-JJ', 'consult_btn_text': 'Book Consultation'},
            'form': {'label': '', 'title': '', 'description': '', 'privacy': '',
                     'program_options': ['Foundations Program']},
            'cards': [],
            'campus': None, 'desk': {'label': '', 'services': []},
            'service_areas': {'title': '', 'description': '', 'areas': [], 'note': ''},
            'fleet': {'title': '', 'description': ''},
            'faq': {'label': '', 'title': '', 'description': '', 'items': []},
            'cta': {'label': '', 'title': '', 'description': '', 'phone': '', 'map_text': ''},
        }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def inquiry_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'success': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)

    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict()

    name = (payload.get('name') or '').strip()
    email = (payload.get('email') or '').strip()
    phone = (payload.get('phone') or '').strip()

    if not name or not email or not phone:
        resp = JsonResponse({'success': False, 'error': 'Name, email and phone are required.'}, status=400)
        return _add_cors(resp, request)

    method = payload.get('contact_method') or 'email'
    if method not in dict(ContactInquiry.CONTACT_METHOD_CHOICES):
        method = 'email'

    inquiry = ContactInquiry.objects.create(
        name=name,
        email=email,
        phone=phone,
        program=(payload.get('program') or '').strip(),
        contact_method=method,
        message=(payload.get('message') or '').strip(),
        has_learner_permit=bool(payload.get('has_learner_permit')),
    )
    # — Email alerts (branded, logo icon) —
    try:
        from config.email_utils import send_branded_mail, get_admin_emails, site_link, backend_link
        # Admin alert
        _django_link = backend_link(f'django-admin/cms/contactinquiry/{inquiry.id}/change/')
        _react_link = site_link('admin/inquiries')
        admin_body = f"<p><strong>New inquiry from {inquiry.name}</strong> — {inquiry.email} • {inquiry.phone}</p><p>Program: {inquiry.program or '—'} • Via: {inquiry.get_contact_method_display()} • Permit: {'Yes' if inquiry.has_learner_permit else 'No'}</p><p>Message:</p><p style='background:#f9fafb; border:1px solid #e6e8ec; border-radius:0; padding:12px;'>{inquiry.message or '—'}</p><p style='font-size:11px; color:#6b7280;'>View in admin: <a href='{_django_link}'>Django admin</a> • <a href='{_react_link}'>React admin</a></p>"
        send_branded_mail(subject=f"[J&J] New inquiry — {inquiry.name} • {inquiry.program or 'General'}", heading=f"New inquiry from {inquiry.name}", body_html=admin_body, to_emails=get_admin_emails(), title="New Inquiry", cta_text="Open Inquiries", cta_url=_react_link)
        # User confirmation
        user_body = f"<p>Hi {inquiry.name},</p><p>We received your inquiry for <strong>{inquiry.program or 'our programs'}</strong> and will reply within hours via {inquiry.get_contact_method_display().lower()}.</p><p>Our team: 1-800-DRIVE-JJ • info@jandjdrivingschool.org</p>"
        send_branded_mail(subject="We received your inquiry — J & J Driving School", heading="Thanks for reaching out!", body_html=user_body, to_emails=inquiry.email, title="Received", cta_text="Explore Programs", cta_url=site_link('programs'))
    except Exception:
        import traceback; traceback.print_exc()
    resp = JsonResponse({'success': True, 'id': inquiry.id, 'name': inquiry.name})
    return _add_cors(resp, request)

@csrf_exempt
def chat_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'success': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)

    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict()

    message = (payload.get('message') or '').strip()
    data = chatbot_answer(message)
    data['success'] = True
    data['reply'] = data.get('reply') or ''
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def gallery_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    hero = GalleryHero.objects.filter(is_active=True).order_by('-updated_at').first()
    hero = hero or GalleryHero.objects.order_by('-updated_at').first()

    def url_or_none(field):
        return request.build_absolute_uri(field.url) if field else None

    items = GalleryItem.objects.filter(is_active=True).order_by('order', 'pk')

    data = {
        'hero': {
            'label': hero.label if hero else 'VISUAL ARCHIVE',
            'title': hero.title if hero else 'Life Behind the Wheel',
            'description': hero.description if hero else '',
            'image': url_or_none(hero.image) if hero else None,
        },
        'items': [
            {
                'id': item.id,
                'category': item.category,
                'category_label': item.get_category_display(),
                'image': url_or_none(item.image),
                'alt': item.alt,
                'title': item.title,
                'description': item.description,
                'is_video': item.is_video,
                'video': url_or_none(item.video),
                'video_url': item.video_url,
                'duration': item.duration,
            }
            for item in items
        ],
    }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def footer_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    footer = SiteFooter.objects.filter(is_active=True).order_by('-updated_at').first()
    footer = footer or SiteFooter.objects.order_by('-updated_at').first()

    def url_or_none(field):
        return request.build_absolute_uri(field.url) if field else None

    if not footer:
        data = {
            'description': '',
            'logo': None,
            'contact': {'title': 'Contact Us', 'phone': '', 'email': '', 'address': '', 'hours': ''},
            'quick_links': {'title': 'Quick Links', 'items': []},
            'socials': {'title': 'Follow Us', 'items': []},
            'bottom_text': '',
        }
    else:
        links = FooterLink.objects.filter(footer=footer, is_active=True).order_by('order', 'pk')
        socials = FooterSocial.objects.filter(footer=footer, is_active=True).order_by('order', 'pk')
        data = {
            'description': footer.description,
            'logo': url_or_none(footer.logo),
            'contact': {
                'title': footer.contact_title,
                'phone': footer.phone,
                'email': footer.email,
                'address': footer.address,
                'hours': footer.hours,
            },
            'quick_links': {
                'title': footer.quick_links_title,
                'items': [{'id': l.id, 'title': l.title, 'url': l.url} for l in links],
            },
            'socials': {
                'title': footer.social_links_title,
                'items': [
                    {'id': s.id, 'name': s.name, 'url': s.url,
                     'icon': url_or_none(s.icon), 'material_icon': s.material_icon}
                    for s in socials
                ],
            },
            'bottom_text': footer.bottom_text,
        }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def languages_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from .models import Language
    langs = Language.objects.filter(is_active=True).order_by('order', 'name')
    default = langs.filter(is_default=True).first() or langs.first()
    data = {
        'default': default.code if default else 'en',
        'languages': [
            {'code': l.code, 'name': l.name, 'native_name': l.native_name, 'flag': l.flag, 'direction': l.direction, 'is_default': l.is_default}
            for l in langs
        ],
    }
    resp = JsonResponse(data)
    return _add_cors(resp, request)


@csrf_exempt
def translations_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from .models import Language, Translation
    lang = (request.GET.get('lang') or request.GET.get('code') or 'en').strip().lower()
    # support ?lang=fr or path param via query
    language = Language.objects.filter(code=lang, is_active=True).first()
    if not language:
        language = Language.objects.filter(is_default=True).first() or Language.objects.filter(is_active=True).first()
    if not language:
        resp = JsonResponse({'lang': lang, 'translations': {}})
        return _add_cors(resp, request)
    # Build nested dict namespace.key -> value, with fallback to default language
    default_lang = Language.objects.filter(is_default=True).first()
    translations = Translation.objects.filter(language=language)
    if default_lang and language.code != default_lang.code:
        # Fill missing keys from default
        existing_keys = {(t.namespace, t.key) for t in translations}
        fallback = Translation.objects.filter(language=default_lang).exclude(
            namespace__in=[], key__in=[]
        )
        # simpler: query default and merge
        fallback_map = {(t.namespace, t.key): t.value for t in Translation.objects.filter(language=default_lang)}
        trans_map = {(t.namespace, t.key): t.value for t in translations}
        merged = {**fallback_map, **trans_map}
    else:
        merged = {(t.namespace, t.key): t.value for t in translations}
    # Nest by namespace
    nested = {}
    for (ns, key), val in merged.items():
        nested.setdefault(ns, {})[key] = val
    resp = JsonResponse({'lang': language.code, 'direction': language.direction, 'translations': nested, 'flat': {f"{ns}.{k}": v for (ns, k), v in merged.items()}})
    return _add_cors(resp, request)


@csrf_exempt
def countries_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from config.models import Country
    qs = Country.objects.filter(is_active=True).order_by('name')
    data = [{'name': c.name, 'iso2': c.iso2, 'flag': c.flag, 'calling_code': c.calling_code, 'national_digits': c.national_digits} for c in qs]
    resp = JsonResponse({'countries': data})
    return _add_cors(resp, request)


@csrf_exempt
def regions_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from config.models import Region
    country = (request.GET.get('country') or '').strip()
    qs = Region.objects.filter(is_active=True).select_related('country')
    if country:
        qs = qs.filter(country__name=country)
    qs = qs.order_by('country__name', 'name')
    data = [{'country': r.country.name, 'name': r.name} for r in qs]
    resp = JsonResponse({'regions': data})
    return _add_cors(resp, request)


@csrf_exempt
def cities_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from config.models import City
    country = (request.GET.get('country') or '').strip()
    region = (request.GET.get('region') or '').strip()
    qs = City.objects.filter(is_active=True).select_related('country', 'region')
    if country:
        qs = qs.filter(country__name=country)
    if region:
        qs = qs.filter(region__name=region)
    qs = qs.order_by('country__name', 'region__name', 'name')
    data = [{'country': c.country.name, 'region': c.region.name, 'name': c.name} for c in qs]
    resp = JsonResponse({'cities': data})
    return _add_cors(resp, request)


@csrf_exempt
def otp_request_api(request):
    """Send a 6-digit verification code to an email (registration step 1).

    Cooldown 60s, max 5 sends/hour per email. Code expires in 10 minutes.
    """
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)
    import random
    from datetime import timedelta
    from django.utils import timezone
    from django.contrib.auth.hashers import make_password
    from config.models import EmailOTP
    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict() if hasattr(request, 'POST') else {}
    email = (payload.get('email') or '').strip().lower()
    import re
    if not email or not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email):
        resp = JsonResponse({'ok': False, 'error': 'Enter a valid email address first.'}, status=400)
        return _add_cors(resp, request)
    now = timezone.now()
    recent = EmailOTP.objects.filter(email=email, purpose='registration', is_consumed=False).order_by('-created_at').first()
    if recent and (now - recent.created_at).total_seconds() < 60:
        wait = 60 - int((now - recent.created_at).total_seconds())
        resp = JsonResponse({'ok': False, 'error': f'Code already sent. Wait {wait}s before requesting again.'}, status=429)
        return _add_cors(resp, request)
    if EmailOTP.objects.filter(email=email, purpose='registration', created_at__gte=now - timedelta(hours=1)).count() >= 5:
        resp = JsonResponse({'ok': False, 'error': 'Too many codes requested. Try again in an hour.'}, status=429)
        return _add_cors(resp, request)
    EmailOTP.objects.filter(email=email, purpose='registration', is_verified=False, is_consumed=False).update(is_consumed=True)
    code = f"{random.randint(0, 999999):06d}"
    EmailOTP.objects.create(email=email, code_hash=make_password(code), purpose='registration',
                            expires_at=now + timedelta(minutes=10))
    try:
        from config.email_utils import send_branded_mail
        send_branded_mail(
            subject='Your J & J verification code',
            heading=f'Your verification code is {code}',
            body_html='<p>Enter this 6-digit code to verify your email and continue your application.</p><p style="font-size:28px; font-weight:800; letter-spacing:6px;">' + code + '</p><p>It expires in 10 minutes. If you did not request this, ignore this email.</p>',
            to_emails=email, title='Email Verification')
    except Exception:
        import traceback; traceback.print_exc()
        resp = JsonResponse({'ok': False, 'error': 'Could not send email. Check the address and try again.'}, status=500)
        return _add_cors(resp, request)
    resp = JsonResponse({'ok': True, 'message': 'Code sent. Check your inbox (and spam).'})
    return _add_cors(resp, request)


@csrf_exempt
def otp_verify_api(request):
    """Verify a 6-digit code. Max 5 attempts per code."""
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)
    from django.utils import timezone
    from django.contrib.auth.hashers import check_password
    from config.models import EmailOTP
    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict() if hasattr(request, 'POST') else {}
    email = (payload.get('email') or '').strip().lower()
    code = (payload.get('code') or '').strip()
    if not email or not code:
        resp = JsonResponse({'ok': False, 'error': 'Email and code are required.'}, status=400)
        return _add_cors(resp, request)
    now = timezone.now()
    otp = EmailOTP.objects.filter(email=email, purpose='registration', is_consumed=False, expires_at__gt=now).order_by('-created_at').first()
    if otp is None:
        resp = JsonResponse({'ok': False, 'error': 'No active code. Request a new one.'}, status=400)
        return _add_cors(resp, request)
    if otp.attempts >= 5:
        otp.is_consumed = True
        otp.save(update_fields=['is_consumed'])
        resp = JsonResponse({'ok': False, 'error': 'Too many wrong attempts. Request a new code.'}, status=429)
        return _add_cors(resp, request)
    otp.attempts += 1
    if not check_password(code, otp.code_hash):
        otp.save(update_fields=['attempts'])
        left = 5 - otp.attempts
        resp = JsonResponse({'ok': False, 'error': f'Incorrect code. {left} attempt{"s" if left != 1 else ""} left.'}, status=400)
        return _add_cors(resp, request)
    otp.is_verified = True
    otp.verified_at = now
    otp.save(update_fields=['is_verified', 'verified_at', 'attempts'])
    # Send email alert: user has begun registration process
    try:
        from config.email_utils import send_otp_verified_mail
        send_otp_verified_mail(email, '')
    except Exception:
        import traceback; traceback.print_exc()
    resp = JsonResponse({'ok': True, 'message': 'Email verified. You may continue.'})
    return _add_cors(resp, request)


@csrf_exempt
def public_registration_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    from config.forms import StudentApplicationForm
    from django.contrib.auth.models import User as AuthUser
    from django.utils import timezone
    # Handle portal username/password (create User) — optional for main site /register
    username = (request.POST.get('username') or '').strip()
    password = (request.POST.get('password') or '').strip()
    confirm = (request.POST.get('confirm_password') or '').strip()
    portal_username_error = None
    if username or password or confirm:
        if not username:
            portal_username_error = 'Username is required'
        elif AuthUser.objects.filter(username=username).exists():
            portal_username_error = 'Username already taken'
        elif not password or len(password) < 8:
            portal_username_error = 'Password must be at least 8 characters'
        elif password != confirm:
            portal_username_error = 'Passwords do not match'

    form = StudentApplicationForm(request.POST, request.FILES)
    if portal_username_error:
        form.add_error(None, portal_username_error)
    if form.is_valid() and not portal_username_error:
        # Email OTP gate: when an email is supplied it must have a fresh verified code.
        # Staff creating on behalf (valid staff token) bypass the gate.
        from datetime import timedelta as _otp_delta
        from django.utils import timezone as _otp_tz
        from config.models import EmailOTP as _EmailOTP
        _otp_email = ''
        try:
            _otp_email = (form.cleaned_data.get('email') or '').strip().lower()
        except Exception:
            _otp_email = ''
        if _otp_email:
            _is_staff_req = False
            try:
                from cms.admin_api import _require_staff as _staff_check
                _is_staff_req = _staff_check(request) is None
            except Exception:
                _is_staff_req = False
            if not _is_staff_req:
                _otp_ok = _EmailOTP.objects.filter(
                    email__iexact=_otp_email, purpose='registration', is_verified=True,
                    is_consumed=False, verified_at__gte=_otp_tz.now() - _otp_delta(minutes=30)).exists()
                if not _otp_ok:
                    resp = JsonResponse({'ok': False, 'errors': {'email': ['Please verify your email with the OTP code first.']}}, status=400)
                    return _add_cors(resp, request)
        portal_user = None
        # Use email from StudentApplication form if provided, else fallback
        email_val = (request.POST.get('email') or '').strip()
        if username:
            # Prefer form's email if valid, else username@jandjdrivingschool.org
            if not email_val or '@' not in email_val:
                # Try to get from cleaned_data after form.is_valid
                try:
                    email_val = form.cleaned_data.get('email') or email_val
                except:
                    pass
                if not email_val or '@' not in email_val:
                    email_val = f"{username}@jandjdrivingschool.org"
            portal_user = AuthUser.objects.create_user(username=username, password=password, email=email_val)
            portal_user.is_staff = False
            portal_user.is_active = True
            portal_user.save()
            from config.models import Profile
            Profile.objects.get_or_create(user=portal_user)
        app = form.save(commit=False)
        app.status = 'submitted'
        app.submitted_at = timezone.now()
        app.save()
        # Consume the portal token if provided
        portal_token = (request.POST.get('portal_token') or '').strip().upper()
        if portal_token:
            try:
                from cms.models import PinToken
                from django.utils import timezone
                token_obj = PinToken.objects.filter(code__iexact=portal_token, status='unused').first()
                if token_obj and not token_obj.is_expired:
                    token_obj.status = 'used'
                    token_obj.used_at = timezone.now()
                    token_obj.used_by = app.application_number
                    token_obj.save(update_fields=['status', 'used_at', 'used_by'])
            except Exception:
                import traceback; traceback.print_exc()
        # Consume the verified OTP so each code verifies exactly one registration
        try:
            from config.models import EmailOTP as _ConsumeOTP
            from django.utils import timezone as _consume_tz
            from datetime import timedelta as _consume_delta
            _ConsumeOTP.objects.filter(
                email__iexact=(app.email or '').strip().lower(), purpose='registration',
                is_verified=True, is_consumed=False,
                verified_at__gte=_consume_tz.now() - _consume_delta(minutes=30)).update(is_consumed=True)
        except Exception:
            pass
        # — Payment (registration step 4): partial amounts are allowed —
        payment_created = None
        payment_error = None
        pay_method_raw = (request.POST.get('payment_method') or '').strip()
        pay_phone = (request.POST.get('payment_payer_phone') or '').strip()
        pay_amount_raw = (request.POST.get('payment_amount') or '').strip().replace(',', '')
        pay_reference = (request.POST.get('payment_reference') or '').strip()
        if pay_method_raw or pay_amount_raw:
            try:
                from decimal import Decimal as _Dec, InvalidOperation as _Inv
                from django.db.models import Q as _Q
                from cms.models import Payment as _Payment, PaymentMethod as _PaymentMethod
                if not pay_method_raw:
                    raise ValueError('Select a payment method.')
                if not pay_phone:
                    raise ValueError('Enter the number you are paying with.')
                if not pay_amount_raw:
                    raise ValueError('Enter the amount paid.')
                try:
                    _amount = _Dec(pay_amount_raw)
                except _Inv:
                    raise ValueError('Amount must be a number.')
                if _amount <= 0:
                    raise ValueError('Amount must be greater than zero.')
                _method = None
                if pay_method_raw.isdigit():
                    _method = _PaymentMethod.objects.filter(pk=int(pay_method_raw), is_active=True).first()
                if _method is None:
                    _method = _PaymentMethod.objects.filter(
                        _Q(code__iexact=pay_method_raw) | _Q(name__iexact=pay_method_raw), is_active=True).first()
                _pay = _Payment(application=app, method=_method,
                                method_name=(_method.name if _method else pay_method_raw)[:80],
                                payer_phone=pay_phone[:40], amount_paid=_amount,
                                reference=pay_reference[:120], status='pending')
                _proof = request.FILES.get('payment_proof')
                if _proof:
                    _pay.proof = _proof
                _save_err = None
                try:
                    from cms.admin_api import _save_with_fallback as _save_fb
                    _save_err = _save_fb(_pay)
                except Exception as _ex:
                    _save_err = str(_ex)
                if _pay.pk:
                    payment_created = {'id': _pay.pk, 'amount': str(_pay.amount_paid), 'method': _pay.method_name}
                if _save_err and not _pay.pk:
                    raise ValueError(f'Could not save payment: {_save_err}')
                if _save_err and _pay.pk:
                    payment_error = f'Payment recorded, but the proof upload failed: {_save_err}'
            except Exception as _ex:
                payment_error = str(_ex)
        # — Email alerts (branded): admins + student confirmation —
        try:
            from config.email_utils import send_branded_mail, get_admin_emails, send_registration_submitted_mail, site_link, backend_link
            _django_link = backend_link(f'django-admin/config/studentapplication/{app.pk}/change/')
            _react_link = site_link('admin/students')
            admin_body = f"<p><strong>New registration {app.application_number}</strong> — {app.surname}, {app.other_names} • {app.phone_numbers}</p><p>Training: {app.training_type} • {app.training_duration} • SLe {app.cost or '—'}</p><p>DOB: {app.date_of_birth} • Gender: {app.gender} • Nationality: {app.nationality} • {app.birth_region or ''} {app.birth_city or ''}</p><p>View: <a href='{_django_link}'>Django admin</a> • <a href='{_react_link}'>React admin</a></p>"
            send_branded_mail(subject=f"[J&J] New registration — {app.application_number} • {app.surname}", heading=f"New student: {app.surname}, {app.other_names}", body_html=admin_body, to_emails=get_admin_emails(), title="New Registration", cta_text="Open Students", cta_url=_react_link)
            if app.email:
                send_registration_submitted_mail(app.email, f"{app.other_names} {app.surname}".strip(), app.application_number)
        except Exception:
            import traceback; traceback.print_exc()
        resp = JsonResponse({'ok': True, 'id': app.pk, 'application_number': app.application_number, 'applicant': f"{app.surname}, {app.other_names}",
                             'payment': payment_created, 'payment_error': payment_error})
        return _add_cors(resp, request)
    # Build errors dict matching admin AJAX shape
    errors = {name: [str(e) for e in errs] for name, errs in form.errors.items()}
    resp = JsonResponse({'ok': False, 'errors': errors, 'non_field': [str(e) for e in form.non_field_errors()]}, status=400)
    return _add_cors(resp, request)


@csrf_exempt
def verify_api(request, application_number):
    """Public ID-card verification — scanned from the card QR.

    Only approved applications disclose details. Anything else returns
    valid:false with a generic message (no personal data leaks).
    """
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)
    from config.models import StudentApplication
    app = StudentApplication.objects.filter(application_number__iexact=(application_number or '').strip()).first()
    if app is None or app.status != 'approved':
        resp = JsonResponse({'ok': True, 'valid': False,
                             'message': 'No valid credential found for this ID. Contact info@jandjdrivingschool.org.'})
        return _add_cors(resp, request)
    from datetime import date as date_cls
    valid_thru = date_cls.today().replace(year=date_cls.today().year + 1).strftime('%m/%Y')
    resp = JsonResponse({'ok': True, 'valid': True,
                         'full_name': f"{app.other_names} {app.surname}".strip(),
                         'application_number': app.application_number,
                         'training_type': app.training_type,
                         'training_duration': app.training_duration,
                         'phone': app.phone_numbers,
                         'address': app.address,
                         'province': app.birth_region or '',
                         'city': app.birth_city or '',
                         'photo': request.build_absolute_uri(app.passport_photo.url) if app.passport_photo else None,
                         'status': app.status,
                         'valid_thru': valid_thru})
    return _add_cors(resp, request)


@csrf_exempt
def portal_token_validate(request):
    """Validate a PIN token for portal access.

    POST { token: "ABC123DEF456" } → { ok: true, token: {...} } or { ok: false, error: "..." }
    """
    if request.method == 'OPTIONS':
        return _add_cors(JsonResponse({}), request)
    if request.method != 'POST':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405), request)
    import json
    from cms.models import PinToken
    from django.utils import timezone
    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict() if hasattr(request, 'POST') else {}
    token_code = (payload.get('token') or '').strip().upper()
    if not token_code or len(token_code) != 12:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Enter a valid 12-character token.'}, status=400), request)
    try:
        token = PinToken.objects.get(code__iexact=token_code)
    except PinToken.DoesNotExist:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Invalid token. Contact admin for a valid access token.'}, status=404), request)
    if token.status == 'used':
        return _add_cors(JsonResponse({'ok': False, 'error': 'This token has already been used.'}, status=400), request)
    if token.is_expired:
        return _add_cors(JsonResponse({'ok': False, 'error': 'This token has expired.'}, status=400), request)
    # Token is valid — return success (actual consumption happens when registration completes)
    return _add_cors(JsonResponse({'ok': True, 'token': {'code': token.code, 'purpose': token.purpose}}), request)


@csrf_exempt
def testimonials_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed'}, status=405)
        return _add_cors(resp, request)
    sec = TestimonialSection.objects.filter(is_active=True).order_by('-updated_at').first()
    section = TestimonialSection.objects.order_by('-updated_at').first()
    sec = sec or section
    if not sec:
        data = {'label': 'STUDENT SUCCESS', 'title': 'Stories from Our Graduates', 'description': '', 'items': []}
    else:
        items = Testimonial.objects.filter(section=sec, is_active=True).order_by('order', 'pk')
        data = {
            'label': sec.label,
            'title': sec.title,
            'description': sec.description,
            'items': [
                {
                    'id': t.id,
                    'name': t.name,
                    'program': t.program,
                    'quote': t.quote,
                    'photo': request.build_absolute_uri(t.photo.url) if t.photo else None,
                    'initials': initials_from_name(t.name),
                    'rating': 5,
                }
                for t in items
            ],
        }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def portal_login_api(request):
    """Student portal login — username + password created during registration.

    Only approved students may login. Returns 401 for bad credentials,
    403 with a clear message for pending/rejected/missing applications.
    Staff users bypass the application check (for testing).
    """
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'POST':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)
    try:
        payload = json.loads(request.body or '{}')
    except json.JSONDecodeError:
        payload = request.POST.dict() if hasattr(request, 'POST') else {}
    username = (payload.get('username') or '').strip()
    password = (payload.get('password') or '').strip()
    if not username or not password:
        resp = JsonResponse({'ok': False, 'error': 'Username and password are required.'}, status=400)
        return _add_cors(resp, request)

    from django.contrib.auth import authenticate
    from django.contrib.auth.models import User as AuthUser
    from config.models import StudentApplication

    user = authenticate(request, username=username, password=password)
    if user is None:
        # allow login via email address as username
        try:
            u = AuthUser.objects.filter(email__iexact=username).first()
            if u:
                user = authenticate(request, username=u.username, password=password)
        except Exception:
            pass
    if user is None or not user.is_active:
        resp = JsonResponse({'ok': False, 'error': 'Invalid username or password.'}, status=401)
        return _add_cors(resp, request)

    # Staff can always log in to the portal (for testing / support)
    if user.is_staff:
        import base64
        import time
        token = base64.b64encode(f"{user.username}:{int(time.time())}".encode()).decode()
        resp = JsonResponse({'ok': True, 'username': user.username, 'email': user.email,
                             'token': token, 'is_staff': True, 'photo': None,
                             'application': None, 'message': 'Staff login — no application check.'})
        return _add_cors(resp, request)

    # Link portal User -> StudentApplication via matching email
    apps = StudentApplication.objects.filter(email__iexact=user.email).order_by('-created_at') if user.email else StudentApplication.objects.none()
    app = apps.first() if apps else None
    if app is None:
        resp = JsonResponse({'ok': False, 'error': 'No application found for this account. Please register first.'}, status=403)
        return _add_cors(resp, request)
    if app.status == 'approved':
        import base64
        import time
        token = base64.b64encode(f"{user.username}:{int(time.time())}".encode()).decode()
        photo_url = request.build_absolute_uri(app.passport_photo.url) if app.passport_photo else None
        resp = JsonResponse({'ok': True, 'username': user.username, 'email': user.email, 'token': token,
                             'photo': photo_url,
                             'application': {'id': app.pk, 'application_number': app.application_number,
                                             'status': app.status, 'training_type': app.training_type,
                                             'training_duration': app.training_duration,
                                             'applicant': f"{app.surname}, {app.other_names}",
                                             'phone': app.phone_numbers,
                                             'photo': photo_url}})
        return _add_cors(resp, request)
    if app.status in ('submitted', 'draft'):
        resp = JsonResponse({'ok': False, 'error': f"Application {app.application_number} is still pending review (status: {app.status}). You'll be able to login once approved.", 'status': app.status, 'application_number': app.application_number}, status=403)
        return _add_cors(resp, request)
    # rejected (or anything else)
    resp = JsonResponse({'ok': False, 'error': f"Application {app.application_number} was rejected. Please contact info@jandjdrivingschool.org for next steps.", 'status': app.status, 'application_number': app.application_number}, status=403)
    return _add_cors(resp, request)


@csrf_exempt
def portal_schedules_api(request):
    """Student portal — schedules assigned to the logged-in student.

    Auth: session or `Authorization: Bearer <base64(username:timestamp)>` token
    (same token issued by portal_login_api). Matches schedules by the
    student's email (Schedule.student_email or linked StudentApplication).
    """
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)

    user = None
    if hasattr(request, 'user') and getattr(request.user, 'is_authenticated', False):
        user = request.user
    if user is None:
        auth_header = request.headers.get('Authorization', '') or request.headers.get('authorization', '')
        token = auth_header.strip()
        if token.lower().startswith('bearer '):
            token = token[7:].strip()
        elif token.lower().startswith('token '):
            token = token[6:].strip()
        if token:
            import base64
            try:
                username = base64.b64decode(token + '===').decode().split(':', 1)[0].strip()
            except Exception:
                username = token.strip()
            if username:
                from django.contrib.auth.models import User as AuthUser
                user = AuthUser.objects.filter(username=username, is_active=True).first()
    if user is None:
        resp = JsonResponse({'ok': False, 'error': 'Authentication required. Please login.'}, status=401)
        return _add_cors(resp, request)

    from config.models import StudentApplication
    from .models import Schedule
    from django.db.models import Q
    from datetime import date as date_cls

    app_ids = list(StudentApplication.objects.filter(email__iexact=user.email).values_list('id', flat=True)) if user.email else []
    if user.email or app_ids:
        filt = Q()
        if user.email:
            filt = filt | Q(student_email__iexact=user.email)
        if app_ids:
            filt = filt | Q(student_application_id__in=app_ids)
        qs = Schedule.objects.filter(filt).order_by('date', 'start_time')
    else:
        qs = Schedule.objects.none()

    today = date_cls.today()
    items = []
    upcoming = 0
    for s in qs[:200]:
        is_upcoming = s.date >= today and s.status in ('scheduled', 'in_progress', 'rescheduled')
        if is_upcoming:
            upcoming += 1
        items.append({
            'id': s.id,
            'title': s.title,
            'description': s.description,
            'date': s.date.isoformat(),
            'start_time': s.start_time.strftime('%H:%M:%S'),
            'end_time': s.end_time.strftime('%H:%M:%S'),
            'duration_minutes': s.duration_minutes,
            'period': s.period,
            'period_label': s.get_period_display(),
            'status': s.status,
            'status_label': s.get_status_display(),
            'day_label': s.get_day_of_week_display() if s.day_of_week is not None else '',
            'instructor': s.instructor.name if s.instructor else '',
            'course': s.course.title if s.course else '',
            'location': s.location,
            'vehicle': s.vehicle,
            'color': s.color,
            'is_upcoming': is_upcoming,
        })
    resp = JsonResponse({'ok': True, 'items': items, 'count': len(items),
                         'upcoming': upcoming, 'username': user.username})
    return _add_cors(resp, request)


@csrf_exempt
def programs_api(request):
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)
    hero = ProgramHero.objects.filter(is_active=True).order_by('-updated_at').first()
    heroes = ProgramHero.objects.order_by('-updated_at').first()
    hero = hero or heroes
    reasons = WhyChooseReason.objects.filter(hero=hero).order_by('order') if hero else WhyChooseReason.objects.none()
    programs = Course.objects.filter(is_active=True).order_by('price')
    data = {
        'hero': {
            'title': hero.title if hero else 'Our Programs',
            'description': hero.description if hero else 'Flexible courses for every driver, from first-timers to refreshers.',
            'banner_image': request.build_absolute_uri(hero.banner_image.url) if (hero and hero.banner_image) else None,
            'why_title': hero.why_title if hero else 'Why Choose Us',
            'why_description': hero.why_description if hero else '',
        },
        'reasons': [
            {
                'id': r.id,
                'icon': r.icon,
                'title': r.title,
                'description': r.description,
                'icon_color': r.icon_color,
            }
            for r in reasons
        ],
        'programs': [
            {
                'id': p.id,
                'title': p.title,
                'slug': p.slug,
                'description': p.description,
                'short_description': p.short_description,
                'duration': p.duration,
                'price': str(p.price),
                'currency': 'SLe',
                'tag': p.get_tag_display() if p.tag else '',
                'image': request.build_absolute_uri(p.image.url) if p.image else None,
            }
            for p in programs
        ],
    }
    resp = JsonResponse(data)
    return _add_cors(resp, request)

@csrf_exempt
def portal_certificate_api(request):
    """Student portal — the logged-in student's certificate + course progress.

    Returns:
      ok, finished (course done), certificate (dict | null), can_print (assigned),
      template (design for rendering), progress info.
    Course finish is auto-evaluated (duration weeks or all lessons done) and a
    Certificate row is created automatically once finished (status='generated').
    The certificate only becomes printable/downloadable once an admin assigns it.
    """
    if request.method == 'OPTIONS':
        resp = JsonResponse({})
        return _add_cors(resp, request)
    if request.method != 'GET':
        resp = JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
        return _add_cors(resp, request)

    user = None
    if hasattr(request, 'user') and getattr(request.user, 'is_authenticated', False):
        user = request.user
    if user is None:
        auth_header = request.headers.get('Authorization', '') or request.headers.get('authorization', '')
        token = auth_header.strip()
        if token.lower().startswith('bearer '):
            token = token[7:].strip()
        elif token.lower().startswith('token '):
            token = token[6:].strip()
        if token:
            import base64
            try:
                username = base64.b64decode(token + '===').decode().split(':', 1)[0].strip()
            except Exception:
                username = token.strip()
            if username:
                from django.contrib.auth.models import User as AuthUser
                user = AuthUser.objects.filter(username=username, is_active=True).first()
    if user is None:
        resp = JsonResponse({'ok': False, 'error': 'Authentication required. Please login.'}, status=401)
        return _add_cors(resp, request)

    from config.models import StudentApplication
    from cms.models import Certificate, CertificateTemplate, Schedule
    from cms.certificates import check_and_generate, course_finished, start_date, parse_weeks

    app = None
    if user.email:
        app = (StudentApplication.objects.filter(email__iexact=user.email)
               .order_by('-created_at').first())
    if app is None:
        resp = JsonResponse({'ok': True, 'finished': False, 'certificate': None,
                             'can_print': False, 'application': None,
                             'message': 'No application found for this account.'})
        return _add_cors(resp, request)

    # Auto-generate if finished and missing
    finished, completed_at, reason = course_finished(app)
    cert = Certificate.objects.filter(student=app).first()
    if finished and cert is None:
        try:
            check_and_generate(student=app)
            cert = Certificate.objects.filter(student=app).first()
        except Exception:
            import traceback; traceback.print_exc()

    # lessons progress for the portal UI
    lessons = Schedule.objects.filter(student_application=app)
    total_lessons = lessons.count()
    done_lessons = lessons.filter(status='completed').count()

    tpl = CertificateTemplate.current()
    from django.conf import settings as _settings
    def _u(field):
        try:
            return request.build_absolute_uri(field.url) if field else None
        except Exception:
            return None

    cert_data = None
    if cert:
        cert_data = {
            'id': cert.id,
            'certificate_number': cert.certificate_number,
            'student_name': cert.student_name,
            'application_number': cert.application_number,
            'course_name': cert.course_name,
            'duration': cert.duration,
            'completed_at': cert.completed_at.isoformat() if cert.completed_at else None,
            'status': cert.status,
            'assigned_at': cert.assigned_at.isoformat() if cert.assigned_at else None,
            'created_at': cert.created_at.isoformat(),
        }

    template = {
        'eyebrow': tpl.eyebrow, 'title': tpl.title, 'subtitle': tpl.subtitle,
        'body_text': tpl.body_text, 'course_label': tpl.course_label,
        'duration_label': tpl.duration_label, 'date_label': tpl.date_label,
        'number_label': tpl.number_label, 'signatory_name': tpl.signatory_name,
        'signatory_title': tpl.signatory_title, 'signature': _u(tpl.signature),
        'logo': _u(tpl.logo), 'primary_color': tpl.primary_color,
        'accent_color': tpl.accent_color, 'background_color': tpl.background_color,
        'border_style': tpl.border_style, 'show_seal': tpl.show_seal,
        'footer_text': tpl.footer_text,
    }

    weeks = parse_weeks(app.training_duration)
    start = start_date(app)
    resp = JsonResponse({
        'ok': True,
        'finished': finished,
        'finish_reason': reason,
        'completed_at': completed_at.isoformat() if completed_at else None,
        'certificate': cert_data,
        'can_print': bool(cert and cert.status == 'assigned'),
        'template': template,
        'course': {
            'name': app.training_type or '',
            'duration': app.training_duration or '',
            'enrollment_date': start.isoformat() if start else None,
            'weeks': weeks,
            'total_lessons': total_lessons,
            'done_lessons': done_lessons,
            'status': app.status,
        },
    })
    return _add_cors(resp, request)


# ════════════════════════════════════════════════════
# Payments (registration step + student portal)
# ════════════════════════════════════════════════════
def _portal_user(request):
    """Resolve the logged-in portal user from session or Bearer base64(username:timestamp)."""
    user = None
    if hasattr(request, 'user') and getattr(request.user, 'is_authenticated', False):
        user = request.user
    if user is None:
        auth_header = request.headers.get('Authorization', '') or request.headers.get('authorization', '')
        token = auth_header.strip()
        if token.lower().startswith('bearer '):
            token = token[7:].strip()
        elif token.lower().startswith('token '):
            token = token[6:].strip()
        if token:
            import base64
            try:
                username = base64.b64decode(token + '===').decode().split(':', 1)[0].strip()
            except Exception:
                username = token.strip()
            if username:
                from django.contrib.auth.models import User as AuthUser
                user = AuthUser.objects.filter(username=username, is_active=True).first()
    return user


def _payment_method_public_dict(request, m):
    return {
        'id': m.id,
        'name': m.name,
        'code': m.code,
        'logo': request.build_absolute_uri(m.logo.url) if m.logo else None,
        'photo': request.build_absolute_uri(m.photo.url) if m.photo else None,
        'pay_number': m.pay_number,
        'pay_name': m.pay_name,
        'instructions': m.instructions,
        'order': m.order,
    }


@csrf_exempt
def payment_methods_public_api(request):
    """Public — active payment methods for the registration form (method image + pay-to number)."""
    if request.method == 'OPTIONS':
        return _add_cors(JsonResponse({}), request)
    if request.method != 'GET':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405), request)
    from .models import PaymentMethod
    # Only show methods the admin has configured a pay-to number for —
    # students must always see a real number to pay to.
    methods = PaymentMethod.objects.filter(is_active=True).exclude(pay_number='')
    data = [_payment_method_public_dict(request, m) for m in methods]
    return _add_cors(JsonResponse({'ok': True, 'methods': data, 'count': len(data)}), request)


@csrf_exempt
def portal_payment_api(request):
    """Student portal — course cost, everything paid so far and the remaining balance.

    Auth: session or `Authorization: Bearer <base64(username:timestamp)>` (same as
    portal_schedules_api / portal_certificate_api). Partial payments are shown as-is.
    """
    if request.method == 'OPTIONS':
        return _add_cors(JsonResponse({}), request)
    if request.method != 'GET':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405), request)

    user = _portal_user(request)
    if user is None:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Authentication required. Please login.'}, status=401), request)

    from decimal import Decimal
    from config.models import StudentApplication
    from .models import Payment, PaymentReceipt

    app = None
    if user.email:
        app = StudentApplication.objects.filter(email__iexact=user.email).order_by('-created_at').first()
    if app is None:
        return _add_cors(JsonResponse({'ok': True, 'application': None, 'payments': [], 'receipts': [],
                                       'cost': '0', 'paid': '0', 'balance': '0',
                                       'verified': '0', 'pending': '0', 'status': 'none',
                                       'message': 'No application found for this account.'}), request)

    payments = list(Payment.objects.filter(application=app).select_related('method', 'receipt').order_by('-created_at'))
    cost = Decimal(app.cost) if app.cost is not None else Decimal('0')
    verified = sum((p.amount_paid for p in payments if p.status == 'verified'), Decimal('0'))
    pending = sum((p.amount_paid for p in payments if p.status == 'pending'), Decimal('0'))
    paid = verified + pending
    balance = cost - paid
    if balance < 0:
        balance = Decimal('0')

    def _receipt_dict(r):
        return {
            'id': r.id,
            'receipt_number': r.receipt_number,
            'amount': str(r.amount_paid),
            'balance_after': str(r.balance_after),
            'status': r.status,
            'status_label': 'Paid in full' if r.status == 'full' else 'Part payment',
            'issued_at': r.issued_at.isoformat() if r.issued_at else None,
            'issued_display': r.issued_at.strftime('%d %b %Y, %H:%M') if r.issued_at else '',
            'emailed_at': r.emailed_at.isoformat() if r.emailed_at else None,
            'method': r.method_name,
            'reference': r.reference,
            'payment_id': r.payment_id,
        }

    items = [{
        'id': p.id,
        'method': p.method_name or (p.method.name if p.method else ''),
        'method_logo': request.build_absolute_uri(p.method.logo.url) if (p.method and p.method.logo) else None,
        'payer_phone': p.payer_phone,
        'amount': str(p.amount_paid),
        'reference': p.reference,
        'status': p.status,
        'status_label': p.get_status_display(),
        'proof': request.build_absolute_uri(p.proof.url) if p.proof else None,
        'verified_at': p.verified_at.isoformat() if p.verified_at else None,
        'created_at': p.created_at.isoformat() if p.created_at else None,
        'created_display': p.created_at.strftime('%Y-%m-%d %H:%M') if p.created_at else '',
        'receipt': _receipt_dict(p.receipt) if getattr(p, 'receipt', None) else None,
    } for p in payments]

    receipts = [_receipt_dict(r) for r in PaymentReceipt.objects.filter(application=app).select_related('payment')]

    if cost > 0 and paid >= cost:
        status = 'paid_full'
    elif paid > 0:
        status = 'partial'
    else:
        status = 'none'

    # safety net: same weekly reminder the Render cron sends (PaymentReminder log
    # guarantees at most one per 7 days, so double-runs are harmless)
    reminder = None
    if balance > 0 and app.status != 'rejected':
        try:
            from .receipts import send_weekly_reminder_for
            outcome, detail = send_weekly_reminder_for(app)
            if outcome == 'sent':
                reminder = 'A weekly balance reminder was emailed to you just now.'
        except Exception:
            reminder = None

    resp = JsonResponse({
        'ok': True,
        'application': {
            'id': app.id,
            'application_number': app.application_number,
            'training_type': app.training_type,
            'training_duration': app.training_duration,
            'status': app.status,
        },
        'cost': str(cost),
        'paid': str(paid),
        'balance': str(balance),
        'verified': str(verified),
        'pending_verification': str(pending),
        'status': status,
        'count': len(items),
        'payments': items,
        'receipts': receipts,
        'reminder_notice': reminder,
    })
    return _add_cors(resp, request)


def portal_receipt_api(request, pk):
    """Student portal — full-page printable HTML for one of their receipts.

    Auth: same portal Bearer/session as portal_payment_api. The portal fetches
    this as text, opens a blob window and calls print().
    """
    if request.method == 'OPTIONS':
        return _add_cors(JsonResponse({}), request)
    if request.method != 'GET':
        return _add_cors(JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405), request)

    user = _portal_user(request)
    if user is None:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Authentication required. Please login.'}, status=401), request)

    from .models import PaymentReceipt
    from .receipts import render_receipt_html

    receipt = PaymentReceipt.objects.select_related('application').filter(pk=pk).first()
    if receipt is None:
        return _add_cors(JsonResponse({'ok': False, 'error': 'Receipt not found.'}, status=404), request)
    is_staff = bool(getattr(user, 'is_staff', False))
    owns = user.email and receipt.application.email and receipt.application.email.lower() == user.email.lower()
    if not (is_staff or owns):
        return _add_cors(JsonResponse({'ok': False, 'error': 'Not your receipt.'}, status=403), request)

    from django.http import HttpResponse
    resp = HttpResponse(render_receipt_html(receipt, standalone=True), content_type='text/html; charset=utf-8')
    resp['Cache-Control'] = 'private, no-store'
    return _add_cors(resp, request)


@csrf_exempt
def payment_reminders_cron_api(request):
    """External cron trigger for the weekly balance reminders.

    Render's free plan has no cron jobs, so a free scheduler (e.g. cron-job.org)
    can call this once a day with `X-Cron-Secret: <CRON_SECRET>` or
    `?secret=<CRON_SECRET>`. Uses the same `send_weekly_reminder_for` helper as
    the `send_payment_reminders` management command, so the 7-day cadence and
    stop-when-settled behaviour are enforced in code (safe to call often).
    """
    if request.method not in ('GET', 'POST'):
        return JsonResponse({'ok': False, 'error': 'Method not allowed.'}, status=405)
    expected = getattr(settings, 'CRON_SECRET', '') or ''
    if not expected:
        return JsonResponse({'ok': False, 'error': 'CRON_SECRET is not configured.'}, status=503)
    import hmac
    provided = (request.headers.get('X-Cron-Secret') or request.GET.get('secret') or '').strip()
    if not hmac.compare_digest(expected, provided):
        return JsonResponse({'ok': False, 'error': 'Forbidden.'}, status=403)

    from config.models import StudentApplication
    from .receipts import send_weekly_reminder_for
    dry = (request.GET.get('dry_run') or '').lower() in ('1', 'true', 'yes')
    counts = {'sent': 0, 'dry': 0, 'cadence': 0, 'settled': 0, 'no_email': 0, 'error': 0}
    qs = StudentApplication.objects.exclude(status='rejected').filter(email__isnull=False).exclude(email='')
    for app in qs.iterator():
        outcome, _detail = send_weekly_reminder_for(app, dry_run=dry)
        counts[outcome] = counts.get(outcome, 0) + 1
    return JsonResponse({'ok': True, 'dry_run': dry, **counts})
