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

def about_image_path(instance, filename):
    return f"cms/about/{instance.__class__.__name__}/{filename}"

def mentor_photo_path(instance, filename):
    return f"cms/about/mentors/{instance.name.replace(' ', '_')}/{filename}"

class AboutPage(models.Model):
    # Hero
    hero_title = models.CharField(max_length=200, default="About J & J Driving School")
    hero_subtitle = models.TextField(blank=True, help_text="Short hero subtitle")
    hero_image = models.FileField(upload_to=about_image_path, blank=True, null=True, help_text="Hero banner background image")

    # Mission / About section
    mission_watermark = models.CharField(max_length=100, default="MISSION", help_text="Faded background watermark text")
    mission_title = models.CharField(max_length=200, default="Cultivating the Modern Driver.")
    mission_description = models.TextField(blank=True, help_text="Mission paragraph")
    mission_image = models.FileField(upload_to=about_image_path, blank=True, null=True, help_text="Mission section image")
    mission_stat1_value = models.CharField(max_length=50, default="10k+", help_text="e.g. 10k+")
    mission_stat1_label = models.CharField(max_length=100, default="Graduates")
    mission_stat2_value = models.CharField(max_length=50, default="100%")
    mission_stat2_label = models.CharField(max_length=100, default="Certified")

    # Pillars section header
    pillars_label = models.CharField(max_length=100, default="Our Pillars", help_text="Small uppercase label")
    pillars_title = models.CharField(max_length=200, default="The Foundation of Excellence")

    # Mentors section header
    mentors_title = models.CharField(max_length=200, default="The Mentors")
    mentors_description = models.TextField(blank=True)
    mentors_button_text = models.CharField(max_length=100, default="View All Profiles")

    # CTA section
    cta_title = models.CharField(max_length=200, default="Ready to master the road?")
    cta_subtitle = models.TextField(blank=True)
    cta_primary_text = models.CharField(max_length=100, default="Explore Courses")
    cta_secondary_text = models.CharField(max_length=100, default="Book Assessment")

    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "About Page"
        verbose_name_plural = "About Page / Sections"

    def __str__(self):
        return self.hero_title

class AboutPillar(models.Model):
    page = models.ForeignKey(AboutPage, on_delete=models.CASCADE, related_name='pillars')
    icon = models.CharField(max_length=100, help_text="Material Icon name, e.g. shield, tune, psychology")
    title = models.CharField(max_length=150)
    description = models.TextField()
    order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "About Pillar"
        verbose_name_plural = "About Pillars / Why We Excel"
        ordering = ['order', 'title']

    def __str__(self):
        return self.title

class AboutMentor(models.Model):
    page = models.ForeignKey(AboutPage, on_delete=models.CASCADE, related_name='mentors')
    name = models.CharField(max_length=150)
    role = models.CharField(max_length=250, blank=True, help_text="e.g. 15 Years Experience • Defensive Driving Specialist")
    badge = models.CharField(max_length=100, blank=True, help_text="Optional corner badge, e.g. Lead Instructor")
    photo = models.FileField(upload_to=mentor_photo_path, blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "About Mentor"
        verbose_name_plural = "About Mentors / Instructor Profiles"
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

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
        return f"{self.title} - SLe {self.price}"

class ProgramHero(models.Model):
    title = models.CharField(max_length=200, default="Our Programs")
    description = models.TextField(blank=True, help_text="Short description under the title")
    banner_image = models.FileField(upload_to="cms/programs/hero/", blank=True, null=True, help_text="Hero banner background image")
    why_title = models.CharField(max_length=200, default="Why Choose Us")
    why_description = models.TextField(blank=True, help_text="Intro text for the Why Choose Us section")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Program Hero"
        verbose_name_plural = "Program Hero"

    def __str__(self):
        return self.title

def why_icon_path(instance, filename):
    return f"cms/programs/why/{instance.title.replace(' ', '_')}/{filename}"

class WhyChooseReason(models.Model):
    hero = models.ForeignKey(ProgramHero, on_delete=models.CASCADE, related_name='reasons')
    icon = models.CharField(max_length=100, help_text="Material Icon name, e.g. speed, verified, support_agent, local_shipping")
    title = models.CharField(max_length=150)
    description = models.TextField()
    icon_color = models.CharField(max_length=20, default="#f99652", help_text="Hex color for the icon, default orange")
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Why Choose Reason"
        verbose_name_plural = "Why Choose Us / Reasons"
        ordering = ['order', 'title']

    def __str__(self):
        return f"{self.hero.title} - {self.title}"

def testimonial_photo_path(instance, filename):
    return f"cms/testimonials/{instance.name.replace(' ', '_')}/{filename}"

def home_mission_image_path(instance, filename):
    return f"cms/home/mission/{filename}"

class HomeMission(models.Model):
    label = models.CharField(max_length=100, default="OUR MISSION", help_text="Small eyebrow label")
    title = models.CharField(max_length=200, default="Redefining Driver Education.")
    description = models.TextField(help_text="First paragraph")
    description_2 = models.TextField(blank=True, help_text="Second paragraph")
    image = models.FileField(upload_to=home_mission_image_path, blank=True, null=True, help_text="Image card displayed on the left")
    image_alt = models.CharField(max_length=255, blank=True)

    feature1_icon = models.CharField(max_length=100, default="verified", help_text="Material Icon name, e.g. verified")
    feature1_title = models.CharField(max_length=200, default="Certified Instructors")
    feature1_description = models.TextField(blank=True, help_text="State-licensed experts with advanced defensive driving credentials.")

    feature2_icon = models.CharField(max_length=100, default="psychology", help_text="Material Icon name, e.g. psychology")
    feature2_title = models.CharField(max_length=200, default="Focus on Psychology")
    feature2_description = models.TextField(blank=True, help_text="We address driving anxiety and build cognitive resilience.")

    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Home Mission"
        verbose_name_plural = "Home Mission / About-Us Section"

    def __str__(self):
        return self.title

class TestimonialSection(models.Model):
    label = models.CharField(max_length=100, default="STUDENT SUCCESS", help_text="Small eyebrow label")
    title = models.CharField(max_length=200, default="Stories from Our Graduates")
    description = models.TextField(blank=True, help_text="Intro text above the student cards")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Student Success Section"
        verbose_name_plural = "Student Success / Testimonials"

    def __str__(self):
        return self.title

class Testimonial(models.Model):
    section = models.ForeignKey(TestimonialSection, on_delete=models.CASCADE, related_name='testimonials')
    name = models.CharField(max_length=150)
    program = models.CharField(max_length=200, blank=True, help_text="Program badge, e.g. Comprehensive Mastery Graduate")
    quote = models.TextField(help_text="Student testimonial")
    photo = models.FileField(upload_to=testimonial_photo_path, blank=True, null=True, help_text="Optional student photo")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Testimonial"
        verbose_name_plural = "Testimonials / Student Stories"
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

def contact_image_path(instance, filename):
    return f"cms/contact/{filename}"

class ContactPage(models.Model):
    # Hero
    hero_title = models.CharField(max_length=200, default="Get in Touch with J & J Driving School")
    hero_subtitle = models.TextField(blank=True, help_text="Short hero subtitle")
    hero_image = models.FileField(upload_to=contact_image_path, blank=True, null=True, help_text="Hero banner background image")
    call_btn_text = models.CharField(max_length=100, default="Call 1-800-DRIVE-JJ")
    call_btn_phone = models.CharField(max_length=50, default="1-800-DRIVE-JJ")
    consult_btn_text = models.CharField(max_length=100, default="Book Consultation")

    # Inquiry form
    form_label = models.CharField(max_length=150, default="INSTANT RESPONSE INTAKE", help_text="Small eyebrow label above the form")
    form_title = models.CharField(max_length=200, default="Send an Inquiry or Schedule a Consultation")
    form_description = models.TextField(blank=True)
    form_privacy = models.CharField(max_length=250, default="We respect your privacy. No spam. Instant confirmation receipt sent to your email.")
    program_options = models.TextField(blank=True, help_text="One program per line — used as the Program of Interest dropdown", default="Foundations Program\nComprehensive Mastery\nRefresher Course\nIntensive Bootcamp\nInstructor Package\nNot Sure Yet")

    # Main campus & dispatch
    campus_label = models.CharField(max_length=150, default="MAIN CAMPUS & DISPATCH")
    campus_title = models.CharField(max_length=150, default="Walk-ins Welcome")
    campus_subtitle = models.CharField(max_length=150, default="Brooklyn Operational Center")
    campus_description = models.TextField(blank=True, help_text="e.g. Corner of 74th & Ridge Boulevard. Subways: R train at Bay Ridge Ave (3 blocks).")
    campus_address_line1 = models.CharField(max_length=150, default="7420 Ridge Blvd", blank=True)
    campus_address_line2 = models.CharField(max_length=150, default="Brooklyn, NY 11209", blank=True)
    campus_directions_text = models.CharField(max_length=100, default="Get Directions")
    campus_map_url = models.URLField(blank=True, help_text="Google Maps embed URL")

    # Desk services
    desk_label = models.CharField(max_length=150, default="DESK SERVICES AVAILABLE ON-SITE")
    desk_services = models.TextField(blank=True, help_text="One service per line")

    # Service areas
    service_areas_title = models.CharField(max_length=200, default="Door-to-Door Pickup")
    service_areas_description = models.TextField(blank=True, help_text="e.g. We provide complimentary instructor home or high school pickup in the following NYC neighborhoods:")
    service_areas = models.TextField(blank=True, help_text="One neighborhood per line")
    service_areas_note = models.CharField(max_length=100, default="+ Surrounding NYC Zones", blank=True)

    # Fleet
    fleet_title = models.CharField(max_length=150, default="Dual-Pedal Safety Fleet")
    fleet_description = models.TextField(blank=True)

    # FAQ header
    faq_label = models.CharField(max_length=150, default="NEED QUICK CLARIFICATION?")
    faq_title = models.CharField(max_length=200, default="Frequently Asked Questions")
    faq_description = models.TextField(blank=True)

    # Immediate assistance CTA
    cta_label = models.CharField(max_length=150, default="IMMEDIATE ASSISTANCE")
    cta_title = models.CharField(max_length=200, default="Have an urgent scheduling request or road test this week?")
    cta_description = models.TextField(blank=True)
    cta_phone = models.CharField(max_length=50, default="1-800-DRIVE-JJ")
    cta_map_text = models.CharField(max_length=100, default="Directions to Campus")

    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Contact Page"
        verbose_name_plural = "Contact Page / Main Campus"

    def __str__(self):
        return self.hero_title

class ContactCard(models.Model):
    page = models.ForeignKey(ContactPage, on_delete=models.CASCADE, related_name='cards')
    icon = models.CharField(max_length=100, help_text="Material Icon name, e.g. call, mail, location_on, schedule")
    label = models.CharField(max_length=150, help_text="Small label, e.g. HOTLINE")
    title = models.CharField(max_length=150, help_text="e.g. Phone Inquiries")
    description = models.CharField(max_length=300, blank=True)
    line1 = models.CharField(max_length=150, blank=True)
    line2 = models.CharField(max_length=150, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "Contact Card"
        verbose_name_plural = "Contact Info Cards"
        ordering = ['order', 'title']

    def __str__(self):
        return self.title

class Faq(models.Model):
    page = models.ForeignKey(ContactPage, on_delete=models.CASCADE, related_name='faqs')
    question = models.CharField(max_length=300)
    answer = models.TextField()
    order = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "FAQ"
        verbose_name_plural = "Frequently Asked Questions"
        ordering = ['order']

    def __str__(self):
        return self.question

class ContactInquiry(models.Model):
    CONTACT_METHOD_CHOICES = [
        ('call', 'Phone Call'),
        ('email', 'Email'),
        ('sms', 'Text / SMS'),
    ]
    name = models.CharField(max_length=200)
    email = models.EmailField()
    phone = models.CharField(max_length=50)
    program = models.CharField(max_length=200, blank=True, help_text="Program of interest")
    contact_method = models.CharField(max_length=20, choices=CONTACT_METHOD_CHOICES, default='email')
    message = models.TextField(blank=True)
    has_learner_permit = models.BooleanField(default=False, verbose_name="Has active learner permit")
    is_read = models.BooleanField(default=False, verbose_name="Mark as read")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Contact Inquiry"
        verbose_name_plural = "Contact Inquiries / Messages"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} — {self.email}"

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

def footer_logo_path(instance, filename):
    return f"cms/footer/{filename}"

def footer_social_icon_path(instance, filename):
    return f"cms/footer/socials/{instance.name.replace(' ', '_')}/{filename}"

class SiteFooter(models.Model):
    # Brand
    logo = models.FileField(upload_to=footer_logo_path, blank=True, null=True, help_text="Footer logo image. Leave empty to use the site logo.")
    description = models.TextField(blank=True, help_text="Short brand description / tagline shown under the logo")

    # Contact details
    contact_title = models.CharField(max_length=150, default="Contact Us")
    phone = models.CharField(max_length=50, default="1-800-DRIVE-JJ", blank=True)
    email = models.EmailField(default="info@jjdrivingschool.com", blank=True)
    address = models.TextField(blank=True, help_text="Address line(s), e.g. 7420 Ridge Blvd, Suite 4B / Brooklyn, NY 11209")
    hours = models.CharField(max_length=200, blank=True, help_text="Working hours, e.g. Mon–Sat: 8 AM – 7 PM, Sun: 9 AM – 4 PM")

    # Quick links
    quick_links_title = models.CharField(max_length=150, default="Quick Links")

    # Social links
    social_links_title = models.CharField(max_length=150, default="Follow Us")

    # Bottom bar
    bottom_text = models.CharField(max_length=250, blank=True, help_text="Custom bottom-bar text. Leave empty for auto copyright.")

    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Footer"
        verbose_name_plural = "Footer / Sitewide"

    def __str__(self):
        return "Site Footer"

class FooterLink(models.Model):
    footer = models.ForeignKey(SiteFooter, on_delete=models.CASCADE, related_name='links')
    title = models.CharField(max_length=150)
    url = models.CharField(max_length=300, help_text="URL or route, e.g. /about or https://example.com")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Quick Link"
        verbose_name_plural = "Quick Links"
        ordering = ['order', 'title']

    def __str__(self):
        return self.title

class FooterSocial(models.Model):
    footer = models.ForeignKey(SiteFooter, on_delete=models.CASCADE, related_name='socials')
    name = models.CharField(max_length=100, help_text="e.g. Facebook, Instagram, YouTube, TikTok")
    url = models.URLField()
    icon = models.FileField(upload_to=footer_social_icon_path, blank=True, null=True, help_text="Optional icon image (PNG/SVG). Falls back to a Material icon if empty.")
    material_icon = models.CharField(max_length=100, default="share", help_text="Material icon name used as the fallback, e.g. facebook, camera_alt, play_circle")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Social Link"
        verbose_name_plural = "Social Media Links"
        ordering = ['order', 'name']

    def __str__(self):
        return self.name

def gallery_hero_image_path(instance, filename):
    return f"cms/gallery/hero/{filename}"

def gallery_item_image_path(instance, filename):
    return f"cms/gallery/items/{instance.get_category_display().replace(' ', '_')}/{filename}"

def gallery_video_path(instance, filename):
    return f"cms/gallery/videos/{instance.get_category_display().replace(' ', '_')}/{filename}"

class GalleryHero(models.Model):
    label = models.CharField(max_length=100, default="VISUAL ARCHIVE", help_text="Small eyebrow label above the title")
    title = models.CharField(max_length=200, default="Life Behind the Wheel")
    description = models.TextField(blank=True, help_text="Short description under the title")
    image = models.FileField(upload_to=gallery_hero_image_path, blank=True, null=True, help_text="Hero banner background image")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Gallery Hero"
        verbose_name_plural = "Gallery Page / Hero"

    def __str__(self):
        return self.title

class GalleryItem(models.Model):
    CATEGORY_CHOICES = [
        ('trainers', 'Our Trainers'),
        ('vehicles', 'Training Vehicles'),
        ('success', 'Student Success'),
        ('bts', 'Behind the Scenes'),
    ]
    hero = models.ForeignKey(GalleryHero, on_delete=models.CASCADE, related_name='items', null=True, blank=True, help_text="Optional parent hero section")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='trainers')
    image = models.FileField(upload_to=gallery_item_image_path, blank=True, null=True, help_text="Cover image (photo)")
    alt = models.CharField(max_length=255, blank=True, help_text="Alt / description of the image")
    title = models.CharField(max_length=200)
    description = models.CharField(max_length=300, blank=True, help_text="Short caption, one line")
    is_video = models.BooleanField(default=False, help_text="Mark as a video item to show the play button & duration badge")
    video = models.FileField(upload_to=gallery_video_path, blank=True, null=True, help_text="Uploaded video file (MP4)")
    video_url = models.URLField(blank=True, help_text="OR external video URL (YouTube / Vimeo)")
    duration = models.CharField(max_length=20, blank=True, help_text="Duration badge, e.g. 02:15")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Gallery Item"
        verbose_name_plural = "Gallery / Media Items"
        ordering = ['order', 'pk']

    def __str__(self):
        return self.title


# ── Internationalization ────────────────────────────────────────────────
class Language(models.Model):
    code = models.CharField(max_length=10, primary_key=True, help_text="BCP-47 code, e.g. en, fr, ar, zh")
    name = models.CharField(max_length=80, help_text="English name")
    native_name = models.CharField(max_length=80, help_text="Native name, e.g. Français")
    flag = models.CharField(max_length=10, blank=True, help_text="Emoji flag, e.g. 🇬🇧")
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False, help_text="Fallback language")
    direction = models.CharField(max_length=3, choices=[('ltr', 'LTR'), ('rtl', 'RTL')], default='ltr')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = "Language"
        verbose_name_plural = "Languages"

    def __str__(self):
        return f"{self.flag} {self.name} ({self.code})"


class Translation(models.Model):
    language = models.ForeignKey(Language, on_delete=models.CASCADE, related_name='translations')
    namespace = models.CharField(max_length=40, default='common', help_text="Group, e.g. header, hero, footer")
    key = models.CharField(max_length=120, help_text="Dot key, e.g. nav.about")
    value = models.TextField()
    is_auto = models.BooleanField(default=False, help_text="Auto-translated placeholder")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [('language', 'namespace', 'key')]
        ordering = ['language__order', 'namespace', 'key']
        verbose_name = "Translation"
        verbose_name_plural = "Translations"

    def __str__(self):
        return f"[{self.language.code}] {self.namespace}.{self.key}"


# ── Schedule Management ────────────────────────────────────────────────
class Schedule(models.Model):
    PERIOD_CHOICES = [
        ('morning', 'Morning (06:00-12:00)'),
        ('afternoon', 'Afternoon (12:00-18:00)'),
        ('evening', 'Evening (18:00-22:00)'),
        ('full_day', 'Full Day'),
        ('custom', 'Custom'),
    ]
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
        ('rescheduled', 'Rescheduled'),
    ]
    DAY_CHOICES = [
        (0, 'Monday'),
        (1, 'Tuesday'),
        (2, 'Wednesday'),
        (3, 'Thursday'),
        (4, 'Friday'),
        (5, 'Saturday'),
        (6, 'Sunday'),
    ]

    title = models.CharField(max_length=200, help_text="e.g. Driving Lesson - John Doe")
    description = models.TextField(blank=True)
    instructor = models.ForeignKey('cms.Instructor', on_delete=models.SET_NULL, null=True, blank=True, related_name='schedules')
    course = models.ForeignKey('cms.Course', on_delete=models.SET_NULL, null=True, blank=True, related_name='schedules')
    student_name = models.CharField(max_length=200, blank=True, help_text="Student full name")
    student_phone = models.CharField(max_length=50, blank=True)
    student_email = models.EmailField(blank=True, help_text="Student email")
    student_application = models.ForeignKey('config.StudentApplication', on_delete=models.SET_NULL, null=True, blank=True, related_name='schedules')

    # Core scheduling — date + precise time (hour/minute/second)
    date = models.DateField(help_text="Scheduled date")
    start_time = models.TimeField(help_text="Start time (hour:minute:second)")
    end_time = models.TimeField(help_text="End time")
    duration_minutes = models.PositiveIntegerField(default=60, help_text="Duration in minutes")
    # Granular time fields for filtering/analytics (mirrors start_time)
    hour = models.PositiveSmallIntegerField(default=9, help_text="Hour 0-23")
    minute = models.PositiveSmallIntegerField(default=0, help_text="Minute 0-59")
    second = models.PositiveSmallIntegerField(default=0, help_text="Second 0-59")
    # Day/period for recurring & grouping
    day_of_week = models.PositiveSmallIntegerField(choices=DAY_CHOICES, null=True, blank=True, help_text="Auto-filled from date")
    days = models.CharField(max_length=100, blank=True, help_text="Recurring days, e.g. Mon,Wed,Fri or 0,2,4")
    period = models.CharField(max_length=20, choices=PERIOD_CHOICES, default='morning')
    is_recurring = models.BooleanField(default=False)
    recurrence_rule = models.CharField(max_length=100, blank=True, help_text="e.g. weekly, daily, custom cron")

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    location = models.CharField(max_length=200, blank=True, help_text="Pickup location or campus")
    vehicle = models.CharField(max_length=100, blank=True, help_text="Vehicle / plate")

    # For Gantt / timeline
    color = models.CharField(max_length=20, default="#f99652", help_text="Hex color for calendar")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['date', 'start_time']
        verbose_name = "Schedule"
        verbose_name_plural = "Schedules — Lessons & Bookings"

    def save(self, *args, **kwargs):
        # Normalize string input from API/forms into date/time objects
        # (Django keeps assigned strings as-is until DB prep, so .weekday()/.hour would fail)
        from datetime import datetime, date as date_cls
        if isinstance(self.date, str) and self.date.strip():
            try:
                self.date = date_cls.fromisoformat(self.date.strip())
            except ValueError:
                pass
        for _attr in ('start_time', 'end_time'):
            _val = getattr(self, _attr, None)
            if isinstance(_val, str) and _val.strip():
                _v = _val.strip()
                try:
                    _fmt = '%H:%M:%S' if _v.count(':') == 2 else '%H:%M'
                    setattr(self, _attr, datetime.strptime(_v, _fmt).time())
                except ValueError:
                    pass
        # Auto-fill day_of_week/hour/minute/second from date/start_time
        if self.date and self.start_time and not isinstance(self.date, str) and not isinstance(self.start_time, str):
            self.day_of_week = self.date.weekday()
            self.hour = self.start_time.hour
            self.minute = self.start_time.minute
            self.second = self.start_time.second
            # auto period from hour — only when blank so explicit choices (full_day/custom) are respected
            if not self.period:
                if 6 <= self.hour < 12:
                    self.period = 'morning'
                elif 12 <= self.hour < 18:
                    self.period = 'afternoon'
                elif 18 <= self.hour < 22:
                    self.period = 'evening'
            # duration
            try:
                from datetime import datetime
                s = datetime.combine(self.date, self.start_time)
                e = datetime.combine(self.date, self.end_time)
                delta = (e - s).total_seconds() / 60
                if delta > 0:
                    self.duration_minutes = int(delta)
            except Exception:
                pass
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.title} — {self.date} {self.start_time} ({self.get_status_display()})"

# ── PIN Tokens (12-char alphanumeric codes generated by admin) ─────────────
class PinToken(models.Model):
    STATUS_CHOICES = [
        ('unused', 'Unused'),
        ('used', 'Used'),
    ]
    # 12-char alphanumeric space (A-Z, a-z, 0-9) — generated only, never edited
    code = models.CharField(max_length=12, unique=True, help_text="12-char alphanumeric code, e.g. A3K9M2P7X4Y1")
    purpose = models.CharField(max_length=120, blank=True, help_text="Batch label, e.g. Sept intake")
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='unused')
    assigned_to = models.CharField(max_length=200, blank=True, help_text="Who received it — name or application no.")
    expires_at = models.DateTimeField(null=True, blank=True, help_text="Optional expiry")
    used_at = models.DateTimeField(null=True, blank=True)
    used_by = models.CharField(max_length=200, blank=True, help_text="Email or application number of user who redeemed it")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "PIN Token"
        verbose_name_plural = "PIN Tokens"

    def __str__(self):
        return f"{self.code} ({self.get_status_display()})" + (f" — {self.purpose}" if self.purpose else "")

    @property
    def is_expired(self):
        from django.utils import timezone
        return bool(self.expires_at and self.expires_at < timezone.now())


# ── Certificates (auto-generated when a student finishes their course) ─────
class CertificateTemplate(models.Model):
    """Editable certificate design — singleton accessed via .current()."""
    BORDER_CHOICES = [('classic', 'Classic double frame'), ('modern', 'Modern rule frame'), ('minimal', 'Minimal hairline')]

    eyebrow = models.CharField(max_length=160, default="J & J DRIVING SCHOOL", help_text="Small tracked line above the title")
    title = models.CharField(max_length=160, default="Certificate of Completion")
    subtitle = models.CharField(max_length=160, default="This is to certify that")
    body_text = models.TextField(default="{name} has successfully completed the {course} programme ({duration}) of the J & J Driving School curriculum, demonstrating the skill, knowledge and road-craft required to drive with confidence and arrive with purpose.", help_text="Placeholders: {name} {course} {duration} {application_number}")
    course_label = models.CharField(max_length=80, default="Programme")
    duration_label = models.CharField(max_length=80, default="Duration")
    date_label = models.CharField(max_length=80, default="Date of completion")
    number_label = models.CharField(max_length=80, default="Certificate No.")
    signatory_name = models.CharField(max_length=160, default="The Management")
    signatory_title = models.CharField(max_length=160, default="J & J Driving School")
    signature = models.FileField(upload_to="certificates/signatures/", blank=True, null=True, help_text="Hand-drawn / scanned signature")
    logo = models.FileField(upload_to="certificates/logos/", blank=True, null=True, help_text="Leave empty to use the site logo")
    primary_color = models.CharField(max_length=20, default="#0f1115", help_text="Frame / heading color")
    accent_color = models.CharField(max_length=20, default="#f99652", help_text="J&J orange accents")
    background_color = models.CharField(max_length=20, default="#fffdf9")
    border_style = models.CharField(max_length=20, choices=BORDER_CHOICES, default='classic')
    show_seal = models.BooleanField(default=True)
    footer_text = models.CharField(max_length=240, default="Drive with confidence. Arrive with purpose. • Freetown, Sierra Leone")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Certificate Template"
        verbose_name_plural = "Certificate Template"

    def __str__(self):
        return f"Certificate template — {self.title}"

    @classmethod
    def current(cls):
        tpl, _ = cls.objects.get_or_create(pk=1)
        return tpl


class Certificate(models.Model):
    STATUS_CHOICES = [('generated', 'Generated'), ('assigned', 'Assigned to student')]

    student = models.ForeignKey('config.StudentApplication', on_delete=models.SET_NULL, null=True, blank=True, related_name='certificates')
    certificate_number = models.CharField(max_length=40, unique=True, editable=False)
    student_name = models.CharField(max_length=200)
    application_number = models.CharField(max_length=40, blank=True)
    email = models.EmailField(blank=True)
    course_name = models.CharField(max_length=200, default="Driving Programme")
    duration = models.CharField(max_length=80, blank=True)
    completed_at = models.DateField(null=True, blank=True, help_text="When the course finished (duration elapsed or all lessons done)")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='generated')
    assigned_at = models.DateTimeField(null=True, blank=True, help_text="When admin published it to the student portal")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Certificate"
        verbose_name_plural = "Certificates"

    def save(self, *args, **kwargs):
        if not self.certificate_number:
            import re as _re
            last = Certificate.objects.order_by('-id').values_list('certificate_number', flat=True).first()
            seq = 1
            if last:
                m = _re.search(r'(\d+)$', last)
                if m:
                    seq = int(m.group(1)) + 1
            self.certificate_number = f"JJ-CERT-{seq:05d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.certificate_number} — {self.student_name}"


class PaymentMethod(models.Model):
    """A payment channel shown in the registration form (e.g. Orange Money, Africell Money).

    The logo is the small type image/icon, the photo is the larger "how to pay"
    picture (screenshot of the pay screen / QR). The pay-to number is set here
    and shown to students before they submit.
    """
    name = models.CharField(max_length=80, help_text="e.g. Orange Money")
    code = models.SlugField(max_length=40, unique=True, blank=True, help_text="Auto-generated from the name")
    logo = models.FileField(upload_to='cms/payment_methods/', blank=True, null=True, help_text="Type image / logo (small)")
    photo = models.FileField(upload_to='cms/payment_methods/', blank=True, null=True, help_text="Payment type photo (how to pay / QR)")
    pay_number = models.CharField(max_length=40, help_text="Phone number students pay to")
    pay_name = models.CharField(max_length=120, blank=True, help_text="Account / merchant name shown to students")
    instructions = models.TextField(blank=True, help_text="Optional steps shown to the student")
    is_active = models.BooleanField(default=True, help_text="Only active methods appear in the registration form")
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = "Payment Method"
        verbose_name_plural = "Payment Methods"

    def save(self, *args, **kwargs):
        if not self.code:
            from django.utils.text import slugify
            base = slugify(self.name) or 'method'
            code, i = base, 2
            while PaymentMethod.objects.filter(code=code).exclude(pk=self.pk).exists():
                code = f"{base}-{i}"
                i += 1
            self.code = code
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Payment(models.Model):
    """One payment made by (or on behalf of) a student application.

    Partial payments are allowed: the student portal shows the total course
    cost, everything paid so far and the remaining balance.
    """
    STATUS_CHOICES = [('pending', 'Pending'), ('verified', 'Verified'), ('rejected', 'Rejected')]

    application = models.ForeignKey('config.StudentApplication', on_delete=models.CASCADE, related_name='payments')
    method = models.ForeignKey(PaymentMethod, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    method_name = models.CharField(max_length=80, blank=True, help_text="Snapshot of the method at payment time")
    payer_phone = models.CharField(max_length=40, blank=True, help_text="Number the student is paying with")
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2)
    reference = models.CharField(max_length=120, blank=True, help_text="Transaction / pay reference")
    proof = models.FileField(upload_to='cms/payment_proofs/', blank=True, null=True, help_text="Screenshot / receipt of payment")
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Payment"
        verbose_name_plural = "Payments"

    def save(self, *args, **kwargs):
        if not self.method_name and self.method:
            self.method_name = self.method.name
        super().save(*args, **kwargs)

    @property
    def counts_towards_paid(self):
        return self.status in ('pending', 'verified')

    def __str__(self):
        return f"{self.application} — SLe {self.amount_paid} ({self.method_name or 'n/a'})"


class ReceiptSettings(models.Model):
    """Singleton letterhead for payment receipts — including the signature the
    admin uploads so every receipt carries an authorised signature."""
    organization = models.CharField(max_length=160, default="J & J Driving School")
    tagline = models.CharField(max_length=200, default="Drive with confidence. Arrive with purpose.")
    address = models.CharField(max_length=240, default="Freetown, Sierra Leone")
    phone = models.CharField(max_length=80, blank=True, default="+232 76 123 456")
    email = models.EmailField(default="info@jandjdrivingschool.org")
    receipt_title = models.CharField(max_length=120, default="Official Payment Receipt")
    footer_note = models.TextField(default="Thank you for your payment. This receipt is computer-generated and valid without a physical signature only when it bears the authorised digital signature of J & J Driving School.")
    signatory_name = models.CharField(max_length=160, default="The Management")
    signatory_title = models.CharField(max_length=160, default="Accounts Officer — J & J Driving School")
    signature = models.FileField(upload_to='receipts/signatures/', blank=True, null=True, help_text="Scanned/authorised signature shown on every receipt")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Receipt Settings"
        verbose_name_plural = "Receipt Settings"

    @classmethod
    def current(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return f"Receipt settings — {self.organization}"


class PaymentReceipt(models.Model):
    """Official receipt issued for one verified payment (partial or full).

    balance_after captures what the student still owes at the moment the
    receipt was issued — partial receipts show the outstanding balance.
    """
    STATUS_CHOICES = [('partial', 'Part payment'), ('full', 'Paid in full')]

    receipt_number = models.CharField(max_length=40, unique=True, editable=False)
    payment = models.OneToOneField(Payment, on_delete=models.SET_NULL, null=True, blank=True, related_name='receipt')
    application = models.ForeignKey('config.StudentApplication', on_delete=models.CASCADE, related_name='receipts')
    student_name = models.CharField(max_length=200)
    application_number = models.CharField(max_length=40, blank=True)
    course_name = models.CharField(max_length=200, blank=True)
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2)
    cost_at_issue = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    balance_after = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='partial')
    method_name = models.CharField(max_length=80, blank=True)
    payer_phone = models.CharField(max_length=40, blank=True)
    reference = models.CharField(max_length=120, blank=True)
    emailed_at = models.DateTimeField(null=True, blank=True, help_text="When the receipt email was sent")
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-issued_at']
        verbose_name = "Payment Receipt"
        verbose_name_plural = "Payment Receipts"

    def save(self, *args, **kwargs):
        if not self.receipt_number:
            import re as _re
            last = PaymentReceipt.objects.order_by('-id').values_list('receipt_number', flat=True).first()
            seq = 1
            if last:
                m = _re.search(r'(\d+)$', last)
                if m:
                    seq = int(m.group(1)) + 1
            self.receipt_number = f"JJ-RCPT-{seq:05d}"
        super().save(*args, **kwargs)

    @property
    def is_full(self):
        return self.status == 'full'

    def __str__(self):
        return f"{self.receipt_number} — SLe {self.amount_paid} ({self.student_name})"


class PaymentReminder(models.Model):
    """Log of weekly balance-reminder emails — one row per email sent.
    The command uses the newest row to enforce the 7-day cadence and stops
    automatically once the student's balance reaches zero."""
    application = models.ForeignKey('config.StudentApplication', on_delete=models.CASCADE, related_name='payment_reminders')
    balance_at_send = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    subject = models.CharField(max_length=200, blank=True)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-sent_at']
        verbose_name = "Payment Reminder"
        verbose_name_plural = "Payment Reminders"

    def __str__(self):
        return f"Reminder → {self.application} (SLe {self.balance_at_send}) @ {self.sent_at:%Y-%m-%d}"
