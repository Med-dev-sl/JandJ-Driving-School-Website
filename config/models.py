from django.db import models
from django.contrib.auth.models import User


def profile_photo_path(instance, filename):
    ext = filename.split('.')[-1].lower()
    return f"profile_photos/user_{instance.user.id}.{ext}"


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    photo = models.FileField(upload_to=profile_photo_path, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Profile of {self.user.username}"

    @property
    def photo_url(self):
        if self.photo and hasattr(self.photo, 'url'):
            return self.photo.url
        return None


def student_passport_path(instance, filename):
    return f"student_applications/{instance.application_number}/{filename}"


class LetterheadSetting(models.Model):
    name = models.CharField(max_length=160, default="J & J Driving School")
    tagline = models.CharField(max_length=220, default="Drive with confidence. Arrive with purpose.")
    address = models.CharField(max_length=255, default="Freetown, Sierra Leone")
    phone = models.CharField(max_length=80, default="+232 00 000 000")
    email = models.EmailField(blank=True)
    logo = models.FileField(upload_to="letterhead/", blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Letterhead"
        verbose_name_plural = "Letterhead"

    def __str__(self):
        return self.name

    @classmethod
    def current(cls):
        setting = cls.objects.first()
        return setting or cls()


class Country(models.Model):
    name = models.CharField(max_length=100, unique=True)
    iso2 = models.CharField(max_length=2, unique=True, db_index=True)
    calling_code = models.CharField(max_length=8, help_text="ITU E.164 calling code, e.g. +232")
    national_digits = models.PositiveSmallIntegerField(help_text="Typical national significant number length (digits without calling code)")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']
        verbose_name = "Country"
        verbose_name_plural = "Countries"

    def __str__(self):
        return self.name

    @property
    def flag(self):
        return ''.join(chr(0x1F1E6 + ord(c) - ord('A')) for c in self.iso2.upper())


class Region(models.Model):
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name='regions')
    name = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['country__name', 'name']
        unique_together = [('country', 'name')]
        verbose_name = "Region / State"
        verbose_name_plural = "Regions / States"

    def __str__(self):
        return f"{self.name} ({self.country.name})"


class City(models.Model):
    country = models.ForeignKey(Country, on_delete=models.CASCADE, related_name='cities')
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='cities')
    name = models.CharField(max_length=100)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['country__name', 'region__name', 'name']
        unique_together = [('region', 'name')]
        verbose_name = "City"
        verbose_name_plural = "Cities"

    def __str__(self):
        return f"{self.name}, {self.region.name} ({self.country.name})"


class StudentApplication(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    GENDER_CHOICES = [('female', 'Female'), ('male', 'Male'), ('other', 'Other')]
    MARITAL_CHOICES = [
        ('Single', 'Single'),
        ('Married', 'Married'),
        ('Separated', 'Separated'),
        ('Divorced', 'Divorced'),
        ('Widowed', 'Widowed'),
    ]

    application_number = models.CharField(max_length=24, unique=True, editable=False)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='draft')
    surname = models.CharField(max_length=100)
    other_names = models.CharField(max_length=180)
    gender = models.CharField(max_length=12, choices=GENDER_CHOICES)
    date_of_birth = models.DateField()
    nationality = models.CharField(max_length=100)
    birth_region = models.CharField(max_length=100, blank=True, verbose_name="Place of birth (Region)")
    birth_city = models.CharField(max_length=100, blank=True, verbose_name="City of birth")
    marital_status = models.CharField(max_length=60, blank=True, choices=MARITAL_CHOICES)
    address = models.TextField()
    phone_numbers = models.CharField(max_length=160)
    email = models.EmailField(blank=True, help_text="Student email for portal login and alerts")
    occupation = models.CharField(max_length=120, blank=True)
    passport_photo = models.FileField(upload_to=student_passport_path, blank=True, null=True)

    eye_problem = models.BooleanField(default=False)
    mental_illness = models.BooleanField(default=False)
    severe_illness = models.BooleanField(default=False)
    temperament = models.CharField(max_length=30, blank=True)
    health_explanation = models.TextField(blank=True)

    invited_to_police = models.BooleanField(default=False)
    arrested_by_police = models.BooleanField(default=False)
    detained = models.BooleanField(default=False)
    charged_with_offence = models.BooleanField(default=False)
    jailed = models.BooleanField(default=False)

    driven_before = models.BooleanField(default=False)
    vehicle_class = models.CharField(max_length=80, blank=True)
    ready_to_start = models.BooleanField(default=False)
    accepts_other_class = models.BooleanField(default=False)

    training_type = models.CharField(max_length=120)
    training_duration = models.CharField(max_length=80)
    enrollment_date = models.DateField(null=True, blank=True, help_text="When training started — used to auto-generate the certificate after the course duration")
    cost = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    applicant_choice = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Student Registration"
        verbose_name_plural = "Student Registrations"

    def save(self, *args, **kwargs):
        if not self.application_number:
            from uuid import uuid4
            self.application_number = f"JJ-{uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.application_number} - {self.surname}, {self.other_names}"


class EmailOTP(models.Model):
    PURPOSE_CHOICES = [('registration', 'Registration')]

    email = models.EmailField(db_index=True)
    code_hash = models.CharField(max_length=128)
    purpose = models.CharField(max_length=30, choices=PURPOSE_CHOICES, default='registration')
    attempts = models.PositiveSmallIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    is_consumed = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Email OTP"
        verbose_name_plural = "Email OTPs"

    def __str__(self):
        return f"{self.email} - {self.purpose} ({'verified' if self.is_verified else 'pending'})"
