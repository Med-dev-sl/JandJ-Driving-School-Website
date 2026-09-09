from django.http import JsonResponse
from django.views.decorators.http import require_GET
from .models import HomeBanner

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
    resp['Access-Control-Allow-Origin'] = '*'
    return resp