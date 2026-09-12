from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.conf import settings
from .models import HomeBanner, Statistic, Course, ProgramHero, WhyChooseReason, AboutPage, AboutPillar, AboutMentor

def _cors_headers(request):
    # Restrict CORS to allowed origins; fallback to first allowed for simple GET
    origin = request.headers.get('Origin', '')
    allowed = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
    # In DEBUG allow localhost:5173, else strict
    if origin in allowed:
        return origin
    # Public GET endpoints can allow * when not credentialed; prefer specific origin if provided
    return allowed[0] if allowed else '*'

def _add_cors(resp, request):
    origin = _cors_headers(request)
    resp['Access-Control-Allow-Origin'] = origin
    resp['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    resp['Access-Control-Allow-Headers'] = 'Content-Type'
    resp['Vary'] = 'Origin'
    return resp

@require_GET
def home_banner_api(request):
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

@require_GET
def statistics_api(request):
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

@require_GET
def about_api(request):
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

@require_GET
def programs_api(request):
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