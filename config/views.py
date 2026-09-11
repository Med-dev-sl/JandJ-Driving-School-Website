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