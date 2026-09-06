from django.contrib.auth import views as auth_views
from django.contrib.auth import login as auth_login
from django.shortcuts import redirect, render
from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .forms import RememberMeAuthenticationForm, ProfilePhotoForm


class CustomLoginView(auth_views.LoginView):
    form_class = RememberMeAuthenticationForm
    template_name = 'admin/login.html'

    def form_valid(self, form):
        remember_me = form.cleaned_data.get('remember_me')
        if not remember_me:
            self.request.session.set_expiry(0)
            self.request.session.modified = True
        else:
            self.request.session.set_expiry(1209600)
        return super().form_valid(form)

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