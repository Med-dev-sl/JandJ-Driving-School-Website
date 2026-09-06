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