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


class StudentApplication(models.Model):
    STATUS_CHOICES = [('draft', 'Draft'), ('submitted', 'Submitted'), ('approved', 'Approved'), ('rejected', 'Rejected')]
    GENDER_CHOICES = [('female', 'Female'), ('male', 'Male'), ('other', 'Other')]

    application_number = models.CharField(max_length=24, unique=True, editable=False)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='draft')
    surname = models.CharField(max_length=100)
    other_names = models.CharField(max_length=180)
    gender = models.CharField(max_length=12, choices=GENDER_CHOICES)
    age = models.PositiveIntegerField()
    date_of_birth = models.DateField()
    nationality = models.CharField(max_length=100)
    marital_status = models.CharField(max_length=60, blank=True)
    address = models.TextField()
    phone_numbers = models.CharField(max_length=160)
    occupation = models.CharField(max_length=120, blank=True)
    passport_photo = models.FileField(upload_to=student_passport_path, blank=True, null=True)

    eye_problem = models.BooleanField(default=False)
    mental_illness = models.BooleanField(default=False)
    severe_illness = models.BooleanField(default=False)
    temperament = models.CharField(max_length=30, blank=True)
    invited_to_police = models.BooleanField(default=False)
    arrested_by_police = models.BooleanField(default=False)
    detained = models.BooleanField(default=False)
    charged_with_offence = models.BooleanField(default=False)
    jailed = models.BooleanField(default=False)
    health_explanation = models.TextField(blank=True)

    driven_before = models.BooleanField(default=False)
    vehicle_class = models.CharField(max_length=80, blank=True)
    ready_to_start = models.BooleanField(default=False)
    accepts_other_class = models.BooleanField(default=False)

    training_type = models.CharField(max_length=120)
    training_duration = models.CharField(max_length=80)
    award = models.CharField(max_length=120, blank=True)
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