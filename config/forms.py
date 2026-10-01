from django import forms
from django.contrib.auth.forms import AuthenticationForm
from cms.models import Course
from .models import City, Country, Profile, Region, StudentApplication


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
            'enrollment_date': forms.DateInput(attrs={'type': 'date'}),
            'address': forms.Textarea(attrs={'rows': 2}),
            'health_explanation': forms.Textarea(attrs={'rows': 3}),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        courses = Course.objects.filter(is_active=True).order_by('title')
        type_choices = [(c.title, c.title) for c in courses]
        if self.instance and self.instance.training_type and self.instance.training_type not in {c.title for c in courses}:
            type_choices.insert(0, (self.instance.training_type, self.instance.training_type))
        self.fields['training_type'].widget = forms.Select(choices=type_choices)
        duration_choices = [(d, d) for d in sorted({c.duration for c in courses if c.duration})]
        if self.instance and self.instance.training_duration and self.instance.training_duration not in {d for d, _ in duration_choices}:
            duration_choices.insert(0, (self.instance.training_duration, self.instance.training_duration))
        self.fields['training_duration'].widget = forms.Select(choices=duration_choices)
        self.fields['training_duration'].required = True
        cost_choices = [(str(c.price), f"SLe {str(c.price)}") for c in courses]
        if self.instance and self.instance.cost is not None and str(self.instance.cost) not in {str(c) for c, _ in cost_choices}:
            cost_choices.insert(0, (str(self.instance.cost), f"SLe {str(self.instance.cost)}"))
        self.fields['cost'].widget = forms.Select(choices=cost_choices)
        self.fields['cost'].label = 'Cost (SLe)'

        countries = Country.objects.filter(is_active=True).order_by('name')
        nat_choices = [(c.name, f"{c.flag} {c.name}") for c in countries]
        if self.instance and self.instance.nationality and self.instance.nationality not in {c.name for c in countries}:
            nat_choices.insert(0, (self.instance.nationality, self.instance.nationality))
        self.fields['nationality'].widget = forms.Select(choices=nat_choices)
        self.fields['phone_numbers'].widget = forms.TextInput(attrs={
            'autocomplete': 'tel',
            'inputmode': 'tel',
            'placeholder': 'e.g. 232 00 000 000',
            'data-calling-code': '',
        })
        # Email field for portal + alerts
        if 'email' in self.fields:
            self.fields['email'].widget = forms.EmailInput(attrs={'placeholder': 'student@example.com', 'autocomplete': 'email'})
            self.fields['email'].required = False
            self.fields['email'].help_text = 'For portal login and email alerts'

        # Birth place: region + city cascade based on nationality
        birth_country_name = (self.data.get('nationality') if self.data else None) or (self.instance.nationality if self.instance else '') or ''
        birth_country = Country.objects.filter(is_active=True, name=birth_country_name).first()
        regions_qs = Region.objects.filter(is_active=True)
        if birth_country:
            regions_qs = regions_qs.filter(country=birth_country)
        else:
            regions_qs = regions_qs.none()
        region_choices = [('', '---------')] + [(r.name, r.name) for r in regions_qs.order_by('name')]
        # Keep existing value if not in filtered list (e.g. nationality changed or legacy data)
        current_region = (self.data.get('birth_region') if self.data else None) or (self.instance.birth_region if self.instance and self.instance.birth_region else '')
        if current_region and current_region not in {c[0] for c in region_choices}:
            region_choices.append((current_region, current_region))
        self.fields['birth_region'].widget = forms.Select(choices=region_choices)
        self.fields['birth_region'].label = 'Place of birth (Region)'
        self.fields['birth_region'].required = False

        selected_region_name = (self.data.get('birth_region') if self.data else None) or (self.instance.birth_region if self.instance and self.instance.birth_region else '')
        cities_qs = City.objects.filter(is_active=True)
        if birth_country and selected_region_name:
            region_obj = Region.objects.filter(country=birth_country, name=selected_region_name).first()
            cities_qs = cities_qs.filter(region=region_obj) if region_obj else cities_qs.none()
        elif birth_country:
            cities_qs = cities_qs.filter(country=birth_country)
        else:
            cities_qs = cities_qs.none()
        city_choices = [('', '---------')] + [(ct.name, ct.name) for ct in cities_qs.order_by('name')]
        current_city = (self.data.get('birth_city') if self.data else None) or (self.instance.birth_city if self.instance and self.instance.birth_city else '')
        if current_city and current_city not in {c[0] for c in city_choices}:
            city_choices.append((current_city, current_city))
        self.fields['birth_city'].widget = forms.Select(choices=city_choices)
        self.fields['birth_city'].label = 'City of birth'
        self.fields['birth_city'].required = False

    def clean_nationality(self):
        nationality = (self.cleaned_data.get('nationality') or '').strip()
        if nationality and not Country.objects.filter(is_active=True, name=nationality).exists():
            raise forms.ValidationError('Select a nationality from the list of countries.')
        return nationality

    def clean_birth_region(self):
        region = (self.cleaned_data.get('birth_region') or '').strip()
        nationality = (self.cleaned_data.get('nationality') or '').strip()
        if not region:
            return region
        country = Country.objects.filter(is_active=True, name=nationality).first()
        if country and not Region.objects.filter(is_active=True, country=country, name=region).exists():
            raise forms.ValidationError(f'Select a valid region for {country.name}.')
        return region

    def clean_birth_city(self):
        city = (self.cleaned_data.get('birth_city') or '').strip()
        region_name = (self.cleaned_data.get('birth_region') or '').strip()
        nationality = (self.cleaned_data.get('nationality') or '').strip()
        if not city:
            return city
        country = Country.objects.filter(is_active=True, name=nationality).first()
        if country and region_name:
            region = Region.objects.filter(country=country, name=region_name).first()
            if region and not City.objects.filter(is_active=True, region=region, name=city).exists():
                raise forms.ValidationError(f'Select a valid city for {region_name}.')
            if not region and not City.objects.filter(is_active=True, country=country, name=city).exists():
                raise forms.ValidationError(f'Select a valid city for {country.name}.')
        elif country and not City.objects.filter(is_active=True, country=country, name=city).exists():
            raise forms.ValidationError(f'Select a valid city for {country.name}.')
        return city

    def clean_phone_numbers(self):
        import re
        phone = (self.cleaned_data.get('phone_numbers') or '').strip()
        nationality = (self.cleaned_data.get('nationality') or '').strip()
        if not phone:
            return phone
        digits = re.sub(r'\D', '', phone)
        country = Country.objects.filter(is_active=True, name=nationality).first()
        if country and country.national_digits:
            cc = re.sub(r'\D', '', country.calling_code or '')
            local = digits[len(cc):] if cc and digits.startswith(cc) else digits
            if len(local) != country.national_digits and len(digits) != len(cc) + country.national_digits:
                raise forms.ValidationError(
                    f'Phone number for {country.name} should have {country.national_digits} local digits '
                    f'({country.calling_code} + {country.national_digits} digits).'
                )
        if len(digits) < 5:
            raise forms.ValidationError('Enter a valid phone number with at least 5 digits.')
        return phone

    def clean_passport_photo(self):
        photo = self.cleaned_data.get('passport_photo')
        if not photo:
            raise forms.ValidationError('A passport photo is required before this application can be submitted.')
        if photo:
            _validate_image_file(photo)
        return photo