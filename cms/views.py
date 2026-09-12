from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.conf import settings
from .models import HomeBanner, Statistic, Course, ProgramHero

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
def programs_api(request):
    hero = ProgramHero.objects.filter(is_active=True).order_by('-updated_at').first()
    heroes = ProgramHero.objects.order_by('-updated_at').first()
    hero = hero or heroes
    programs = Course.objects.filter(is_active=True).order_by('price')
    data = {
        'hero': {
            'title': hero.title if hero else 'Our Programs',
            'subtitle': hero.subtitle if hero else 'Flexible courses for every driver, from first-timers to refreshers.'
        },
        'programs': [
            {
                'id': p.id,
                'title': p.title,
                'slug': p.slug,
                'description': p.description,
                'short_description': p.short_description,
                'duration': p.duration,
                'price': str(p.price),
                'tag': p.get_tag_display() if p.tag else '',
                'image': request.build_absolute_uri(p.image.url) if p.image else None,
            }
            for p in programs
        ],
    }
    resp = JsonResponse(data)
    return _add_cors(resp, request)