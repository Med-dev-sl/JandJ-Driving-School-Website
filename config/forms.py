from django import forms
from django.contrib.auth.forms import AuthenticationForm
from .models import Profile, StudentApplication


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
    name = getattr(f, 'name', '') or ''
    ext = os.path.splitext(name)[1].lower()
    allowed_ext = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
    if ext and ext not in allowed_ext:
        raise forms.ValidationError('Invalid file type. Allowed: JPG, PNG, WEBP, GIF.')
    # MIME check (when provided by the uploader)
    allowed_mime = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
    content_type = getattr(f, 'content_type', None)
    if content_type and content_type not in allowed_mime:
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


class StudentApplicationForm(forms.ModelForm):
    passport_photo = forms.FileField(
        required=True,
        label='Passport photo',
        widget=forms.FileInput(attrs={'accept': 'image/jpeg,image/png,image/webp'}),
    )

    class Meta:
        model = StudentApplication
        exclude = ('application_number', 'status', 'created_at', 'updated_at', 'submitted_at')
        widgets = {
            'date_of_birth': forms.DateInput(attrs={'type': 'date'}),
            'address': forms.Textarea(attrs={'rows': 2}),
            'health_explanation': forms.Textarea(attrs={'rows': 3}),
        }

    def clean_age(self):
        age = self.cleaned_data['age']
        if age < 16 or age > 100:
            raise forms.ValidationError('Enter an age between 16 and 100.')
        return age

    def clean_passport_photo(self):
        photo = self.cleaned_data.get('passport_photo')
        if not photo:
            raise forms.ValidationError('A passport photo is required before this application can be submitted.')
        if photo:
            _validate_image_file(photo)
        return photo