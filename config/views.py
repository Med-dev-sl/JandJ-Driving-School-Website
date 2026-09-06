from django.contrib.auth import views as auth_views
from django.contrib.auth import login as auth_login
from django.shortcuts import redirect
from .forms import RememberMeAuthenticationForm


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