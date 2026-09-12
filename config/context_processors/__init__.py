from django.conf import settings

def version(request):
    return {
        'version': getattr(settings, 'PORTAL_VERSION', '1.1.0'),
        'version_label': getattr(settings, 'PORTAL_VERSION_LABEL', 'Portal'),
    }

def unread_inquiries(request):
    from cms.models import ContactInquiry
    return {
        'unread_inquiries': ContactInquiry.objects.filter(is_read=False).count(),
    }
