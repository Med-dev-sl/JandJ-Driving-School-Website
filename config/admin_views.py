from django.contrib import messages
from django.contrib.admin.views.decorators import staff_member_required
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.template.loader import render_to_string
from django.urls import reverse
from django.utils import timezone

from .forms import StudentApplicationForm
from .models import LetterheadSetting, StudentApplication


def _is_ajax(request):
    return request.headers.get('x-requested-with') == 'XMLHttpRequest' or \
        request.headers.get('accept') == 'application/json' or \
        request.GET.get('format') == 'json'


def _render_document(application, request):
    return render_to_string('admin/student_application_document.html', {
        'application': application,
        'letterhead': LetterheadSetting.current(),
    }, request=request)


@staff_member_required
def student_registration(request):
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
    return render(request, 'admin/student_registration.html', {
        'form': form,
        'letterhead': letterhead,
        'letterhead_data': letterhead_data,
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