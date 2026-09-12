from django.db import models

def banner_image_path(instance, filename):
    return f"cms/banner/{filename}"

def instructor_photo_path(instance, filename):
    return f"cms/instructors/{instance.name.replace(' ', '_')}/{filename}"

class HomeBanner(models.Model):
    title = models.CharField(max_length=200)
    subtitle = models.CharField(max_length=300, blank=True)
    announcement = models.TextField(blank=True, help_text="Top announcement bar text")
    image = models.FileField(upload_to=banner_image_path, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Home Banner"
        verbose_name_plural = "HomePage Banners / Announcements"
        ordering = ['-created_at']

    def __str__(self):
        return self.title

class AboutContent(models.Model):
    title = models.CharField(max_length=200, default="About J & J Driving School")
    content = models.TextField(help_text="Main about page content (supports HTML)")
    image = models.FileField(upload_to="cms/about/", blank=True, null=True)
    mission = models.TextField(blank=True)
    vision = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "About Content"
        verbose_name_plural = "About Content"

    def __str__(self):
        return self.title

class Course(models.Model):
    TAG_CHOICES = [
        ('best', 'Best'),
        ('popular', 'Popular'),
        ('beginner', 'Beginner'),
        ('advanced', 'Advanced'),
        ('intensive', 'Intensive'),
        ('refresher', 'Refresher'),
    ]
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    description = models.TextField(help_text="Full program description")
    short_description = models.CharField(max_length=300, blank=True, help_text="Short card description")
    duration = models.CharField(max_length=100, blank=True, help_text="e.g. 4 weeks, 10 hours")
    price = models.DecimalField(max_digits=8, decimal_places=2)
    tag = models.CharField(max_length=20, choices=TAG_CHOICES, blank=True, help_text="Badge: Best / Popular / Beginner etc.")
    image = models.FileField(upload_to="cms/programs/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Program"
        verbose_name_plural = "Programs"
        ordering = ['price']

    def __str__(self):
        return f"{self.title} - ${self.price}"

class ProgramHero(models.Model):
    title = models.CharField(max_length=200, default="Our Programs")
    subtitle = models.TextField(blank=True, help_text="Hero subtitle for programs page")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Program Hero"
        verbose_name_plural = "Program Hero"

    def __str__(self):
        return self.title

class ContactInfo(models.Model):
    address = models.TextField()
    phone = models.CharField(max_length=50)
    email = models.EmailField()
    map_embed_url = models.URLField(blank=True, help_text="Google Maps embed URL")
    opening_hours = models.CharField(max_length=200, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Contact Information"
        verbose_name_plural = "Contact Information"

    def __str__(self):
        return self.email

class Instructor(models.Model):
    name = models.CharField(max_length=100)
    bio = models.TextField()
    photo = models.FileField(upload_to=instructor_photo_path, blank=True, null=True)
    specialty = models.CharField(max_length=200, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Instructor"
        verbose_name_plural = "Instructor Profile / Gallery"
        ordering = ['name']

    def __str__(self):
        return self.name

class InstructorGallery(models.Model):
    instructor = models.ForeignKey(Instructor, on_delete=models.CASCADE, related_name='gallery')
    image = models.FileField(upload_to="cms/gallery/")
    caption = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f"{self.instructor.name} - {self.caption or 'Image'}"

class Statistic(models.Model):
    first_time_pass_rate = models.PositiveIntegerField(default=98, help_text="Percentage e.g. 98 for 98%")
    years_experience = models.PositiveIntegerField(default=15)
    confident_drivers = models.PositiveIntegerField(default=5000, help_text="Number e.g. 5000 displays as 5k+")
    average_rating = models.DecimalField(max_digits=3, decimal_places=1, default=5.0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Statistic"
        verbose_name_plural = "Statistics"

    def __str__(self):
        return f"Stats {self.first_time_pass_rate}% | {self.years_experience}+ yrs | {self.confident_drivers} drivers | {self.average_rating} rating"