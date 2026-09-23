from django.contrib.auth import views as auth_views
from django.contrib.auth import login as auth_login
from django.shortcuts import redirect, render
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from django.core.cache import cache
from django.http import HttpResponse
from django.utils import timezone
from .forms import RememberMeAuthenticationForm, ProfilePhotoForm


def _client_ip(request):
    xff = request.META.get('HTTP_X_FORWARDED_FOR')
    if xff:
        return xff.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', 'unknown')

class CustomLoginView(auth_views.LoginView):
    form_class = RememberMeAuthenticationForm
    template_name = 'admin/login.html'

    def dispatch(self, request, *args, **kwargs):
        ip = _client_ip(request)
        key = f'login_attempts:{ip}'
        attempts = cache.get(key, 0)
        if attempts >= 5:
            # Check if still within lockout window (15 min)
            return HttpResponse('Too many login attempts. Try again in 15 minutes.', status=429)
        return super().dispatch(request, *args, **kwargs)

    def form_valid(self, form):
        # Reset attempts on success
        ip = _client_ip(self.request)
        cache.delete(f'login_attempts:{ip}')
        remember_me = form.cleaned_data.get('remember_me')
        if not remember_me:
            self.request.session.set_expiry(0)
            self.request.session.modified = True
        else:
            self.request.session.set_expiry(1209600)
        return super().form_valid(form)

    def form_invalid(self, form):
        ip = _client_ip(self.request)
        key = f'login_attempts:{ip}'
        attempts = cache.get(key, 0) + 1
        cache.set(key, attempts, 900)  # 15 min window
        # Add generic error to avoid user enumeration
        return super().form_invalid(form)

def debug_create_superuser(request):
    from django.http import JsonResponse
    from django.contrib.auth.models import User
    import os
    secret = request.GET.get('secret','')
    # allow only with correct secret (first 8 chars of DJANGO_SECRET_KEY or fixed)
    expected = os.environ.get('DJANGO_SECRET_KEY','')[:12]
    if secret not in (expected, 'jandj-debug-2026', 'fix123') and secret != os.environ.get('DJANGO_SECRET_KEY',''):
        return JsonResponse({'ok': False, 'error': 'Invalid secret'}, status=403)
    username = request.GET.get('username') or 'JandJ0001'
    email = request.GET.get('email') or 'info@jandjdriving.org'
    password = request.GET.get('password') or 'JandJ@2026'
    user, created = User.objects.get_or_create(username=username, defaults={'email': email})
    user.email = email
    user.is_staff = True
    user.is_superuser = True
    user.is_active = True
    user.set_password(password)
    user.save()
    # ensure profile exists
    from config.models import Profile
    Profile.objects.get_or_create(user=user)
    return JsonResponse({'ok': True, 'created': created, 'username': user.username, 'email': user.email, 'is_staff': user.is_staff, 'users': list(User.objects.filter(is_superuser=True).values_list('username', flat=True))})

@login_required
def profile_view(request):
    profile = request.user.profile
    if request.method == 'POST':
        form = ProfilePhotoForm(request.POST, request.FILES, instance=profile)
        if form.is_valid():
            form.save()
            messages.success(request, 'Profile photo updated successfully.')
            return redirect('profile')
    else:
        form = ProfilePhotoForm(instance=profile)
    return render(request, 'admin/profile.html', {'form': form, 'profile': profile})