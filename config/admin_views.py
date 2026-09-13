from django.contrib import messages
from django.contrib.admin.views.decorators import staff_member_required
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.template.loader import render_to_string
from django.urls import reverse
from django.utils import timezone

from cms.models import Course
from .forms import StudentApplicationForm
from .models import City, Country, LetterheadSetting, Region, StudentApplication


def _is_ajax(request):
    return request.headers.get('x-requested-with') == 'XMLHttpRequest' or \
        request.headers.get('accept') == 'application/json' or \
        request.GET.get('format') == 'json'


def _render_document(application, request):
    return render_to_string('admin/student_application_document.html', {
        'application': application,
        'letterhead': LetterheadSetting.current(),
        'country': Country.objects.filter(is_active=True, name=application.nationality).first(),
    }, request=request)


@staff_member_required
def student_registration(request):
    courses = Course.objects.filter(is_active=True).order_by('title')
    countries = Country.objects.filter(is_active=True).order_by('name')
    countries_data = [
        {
            'name': c.name,
            'iso2': c.iso2,
            'calling_code': c.calling_code,
            'national_digits': c.national_digits,
            'flag': c.flag,
        }
        for c in countries
    ]
    if request.method == 'POST':
        form = StudentApplicationForm(request.POST, request.FILES)
        if _is_ajax(request):
            if form.is_valid():
                application = form.save(commit=False)
                application.status = 'submitted'
                application.submitted_at = timezone.now()
                application.save()
                return JsonResponse({
                    'ok': True,
                    'id': application.pk,
                    'application_number': application.application_number,
                    'applicant': f'{application.surname}, {application.other_names}',
                    'download_url': reverse('admin-student-registration-download', args=[application.pk]),
                    'preview_url': reverse('admin-student-registration-preview', args=[application.pk]),
                })
            return JsonResponse({
                'ok': False,
                'non_field': [str(e) for e in form.non_field_errors()],
                'errors': {name: [str(e) for e in errors] for name, errors in form.errors.items()},
            }, status=400)
        if form.is_valid():
            application = form.save(commit=False)
            application.status = 'submitted'
            application.submitted_at = timezone.now()
            application.save()
            return render(request, 'admin/student_registration_success.html', {
                'application': application,
                'letterhead': LetterheadSetting.current(),
            })
    else:
        form = StudentApplicationForm()
    letterhead = LetterheadSetting.current()
    letterhead_data = {
        'name': letterhead.name or 'J & J Driving School',
        'tagline': letterhead.tagline or '',
        'address': letterhead.address or '',
        'phone': letterhead.phone or '',
        'email': letterhead.email or '',
        'logo_url': letterhead.logo.url if getattr(letterhead, 'logo', None) else None,
    }
    courses_data = [
        {
            'title': c.title,
            'duration': c.duration or '',
            'price': str(c.price),
            'tag': c.get_tag_display() or c.tag,
        }
        for c in Course.objects.filter(is_active=True).order_by('title')
    ]
    regions_data = [
        {'country': r.country.name, 'name': r.name}
        for r in Region.objects.filter(is_active=True).select_related('country').order_by('country__name', 'name')
    ]
    cities_data = [
        {'country': ct.country.name, 'region': ct.region.name, 'name': ct.name}
        for ct in City.objects.filter(is_active=True).select_related('country', 'region').order_by('country__name', 'region__name', 'name')
    ]
    return render(request, 'admin/student_registration.html', {
        'form': form,
        'letterhead': letterhead,
        'letterhead_data': letterhead_data,
        'courses_data': courses_data,
        'countries_data': countries_data,
        'regions_data': regions_data,
        'cities_data': cities_data,
    })


@staff_member_required
def student_registration_preview(request, application_id):
    application = get_object_or_404(StudentApplication, pk=application_id)
    document = _render_document(application, request)
    response = HttpResponse(document, content_type='text/html; charset=utf-8')
    response['Content-Disposition'] = f'inline; filename="{application.application_number}.html"'
    return response


@staff_member_required
def student_registration_download(request, application_id):
    application = get_object_or_404(StudentApplication, pk=application_id)
    document = _render_document(application, request)
    response = HttpResponse(document, content_type='text/html; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{application.application_number}.html"'
    return response