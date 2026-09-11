from django import forms
from django.contrib.auth.forms import AuthenticationForm
from .models import Profile


class RememberMeAuthenticationForm(AuthenticationForm):
    remember_me = forms.BooleanField(required=False, label='Remember me')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['username'].widget.attrs.update({'placeholder': 'Enter your username'})
        self.fields['password'].widget.attrs.update({'placeholder': 'Enter your password'})


def _validate_image_file(f):
    import os
    max_size = 5 * 1024 * 1024
    if f.size > max_size:
        raise forms.ValidationError('File too large. Max 5 MB.')
    ext = os.path.splitext(f.name)[1].lower()
    allowed_ext = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
    if ext not in allowed_ext:
        raise forms.ValidationError('Invalid file type. Allowed: JPG, PNG, WEBP, GIF.')
    # MIME check
    allowed_mime = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
    if hasattr(f, 'content_type') and f.content_type not in allowed_mime:
        raise forms.ValidationError('Invalid image MIME type.')
    # Magic bytes (PNG/JPG/GIF/WEBP)
    header = f.read(12)
    f.seek(0)
    if not (header.startswith(b'\xff\xd8\xff') or header.startswith(b'\x89PNG') or header.startswith(b'GIF8') or header[:4] == b'RIFF'):
        raise forms.ValidationError('File is not a valid image.')

class ProfilePhotoForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ['photo']
        widgets = {
            'photo': forms.FileInput(attrs={'accept': 'image/*', 'class': 'photo-input'})
        }

    def clean_photo(self):
        f = self.cleaned_data.get('photo')
        if f:
            _validate_image_file(f)
        return f