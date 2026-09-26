"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.contrib.auth import views as auth_views
from django.http import JsonResponse
from . import views
from .admin_views import student_registration, student_registration_download, student_registration_preview
from cms import admin_api

def health(request):
    return JsonResponse({
        "ok": True,
        "service": "jandj-backend",
        "message": "J & J Driving School API is running",
        "django_admin": "/django-admin/",
        "api": "/api/cms/programs/",
        "docs": "Use /api/cms/programs/, /api/cms/banner/, etc. Frontend is on Vercel.",
    })

urlpatterns = [
    path('', health, name='health'),
    path('api/debug/fix-superuser/', views.debug_create_superuser, name='debug-fix-superuser'),
    path('django-admin/registrations/new/', admin.site.admin_view(student_registration), name='admin-student-registration'),
    path('django-admin/registrations/<int:application_id>/preview/', admin.site.admin_view(student_registration_preview), name='admin-student-registration-preview'),
    path('django-admin/registrations/<int:application_id>/download/', admin.site.admin_view(student_registration_download), name='admin-student-registration-download'),
    path('django-admin/', admin.site.urls),
    path('api/cms/', include('cms.urls')),
    path('api/admin/cms/', include('cms.admin_urls')),
    path('api/admin/login/', admin_api.admin_login_api, name='admin-login'),
    path('login/', views.CustomLoginView.as_view(), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='login'), name='logout'),
    path('profile/', views.profile_view, name='profile'),
    path('password-reset/', auth_views.PasswordResetView.as_view(template_name='registration/password_reset_form.html'), name='password_reset'),
    path('password-reset/done/', auth_views.PasswordResetDoneView.as_view(template_name='registration/password_reset_done.html'), name='password_reset_done'),
    path('reset/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(template_name='registration/password_reset_confirm.html'), name='password_reset_confirm'),
    path('reset/done/', auth_views.PasswordResetCompleteView.as_view(template_name='registration/password_reset_complete.html'), name='password_reset_complete'),
]

# Serve media even in production for local fallback (when Cloudinary not used or fails)
# On Render free tier this is ephemeral, but ensures preview works; use Cloudinary/R2 for persistence
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)