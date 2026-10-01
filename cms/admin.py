from django.contrib import admin
from django.utils.html import format_html
from django.utils import timezone
from .models import (HomeBanner, HomeMission, TestimonialSection, Testimonial, AboutPage, AboutPillar, AboutMentor,
                     Course, ContactInfo, ContactPage, ContactCard, Faq, ContactInquiry,
                     Instructor, InstructorGallery, Statistic, ProgramHero, WhyChooseReason,
                     SiteFooter, FooterLink, FooterSocial, GalleryHero, GalleryItem, Language, Translation, Schedule,
                     PinToken, Certificate, CertificateTemplate, PaymentMethod, Payment)

class InstructorGalleryInline(admin.TabularInline):
    model = InstructorGallery
    extra = 1

@admin.register(HomeBanner)
class HomeBannerAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'announcement_preview', 'is_active', 'updated_at')
    list_filter = ('is_active',)
    search_fields = ('title', 'announcement')
    list_editable = ('is_active',)

    @admin.display(description='Banner')
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:48px;height:28px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:28px;border-radius:6px;">—</span>')

    @admin.display(description='Announcement')
    def announcement_preview(self, obj):
        return (obj.announcement[:60] + '...') if len(obj.announcement) > 60 else obj.announcement or '—'

@admin.register(HomeMission)
class HomeMissionAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    fieldsets = (
        ('Section Header', {'fields': ('label', 'title')}),
        ('Write-up', {'fields': ('description', 'description_2')}),
        ('Image Card', {'fields': ('image', 'image_alt')}),
        ('Feature 1', {'fields': ('feature1_icon', 'feature1_title', 'feature1_description')}),
        ('Feature 2', {'fields': ('feature2_icon', 'feature2_title', 'feature2_description')}),
        ('Settings', {'fields': ('is_active',)}),
    )

    @admin.display(description='Image')
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:48px;height:34px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:34px;border-radius:6px;">—</span>')

class TestimonialInline(admin.TabularInline):
    model = Testimonial
    extra = 1
    ordering = ('order',)

@admin.register(TestimonialSection)
class TestimonialSectionAdmin(admin.ModelAdmin):
    list_display = ('title', 'testimonials_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [TestimonialInline]

    @admin.display(description='Student Stories')
    def testimonials_count(self, obj):
        return obj.testimonials.count()

@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ('photo_thumb', 'name', 'program', 'section', 'order', 'is_active')
    list_filter = ('section', 'is_active')
    search_fields = ('name', 'quote', 'program')
    list_editable = ('order', 'is_active')

    @admin.display(description='Photo')
    def photo_thumb(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:1px solid #1A1A1A;"/>', obj.photo.url)
        return format_html('<span class="avatar-thumb" style="width:34px;height:34px;">{}</span>', obj.name[:1].upper() + (obj.name.split()[1][:1].upper() if len(obj.name.split()) > 1 else ''))

class AboutPillarInline(admin.TabularInline):
    model = AboutPillar
    extra = 1
    ordering = ('order',)

class AboutMentorInline(admin.TabularInline):
    model = AboutMentor
    extra = 1
    ordering = ('order',)

@admin.register(AboutPage)
class AboutPageAdmin(admin.ModelAdmin):
    list_display = ('hero_thumb', 'hero_title', 'mentors_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [AboutPillarInline, AboutMentorInline]
    fieldsets = (
        ('Hero Section', {'fields': ('hero_title', 'hero_subtitle', 'hero_image')}),
        ('Mission Section', {'fields': ('mission_watermark', 'mission_title', 'mission_description', 'mission_image', 'mission_stat1_value', 'mission_stat1_label', 'mission_stat2_value', 'mission_stat2_label')}),
        ('Pillars Section Header', {'fields': ('pillars_label', 'pillars_title')}),
        ('Mentors Section Header', {'fields': ('mentors_title', 'mentors_description', 'mentors_button_text')}),
        ('CTA Section', {'fields': ('cta_title', 'cta_subtitle', 'cta_primary_text', 'cta_secondary_text')}),
        ('Settings', {'fields': ('is_active',)}),
    )

    @admin.display(description='Hero Image')
    def hero_thumb(self, obj):
        if obj.hero_image:
            return format_html('<img src="{}" style="width:60px;height:34px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.hero_image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:60px;height:34px;border-radius:6px;">—</span>')

    @admin.display(description='Mentors')
    def mentors_count(self, obj):
        return obj.mentors.count()

@admin.register(AboutPillar)
class AboutPillarAdmin(admin.ModelAdmin):
    list_display = ('icon_preview', 'title', 'order')
    list_filter = ('page',)
    list_editable = ('order',)

    @admin.display(description='Icon')
    def icon_preview(self, obj):
        return format_html('<div class="material-icons" style="color:#f99652; font-size:20px;">{}</div>', obj.icon)

@admin.register(AboutMentor)
class AboutMentorAdmin(admin.ModelAdmin):
    list_display = ('photo_thumb', 'name', 'role', 'badge', 'order', 'is_active')
    list_editable = ('order', 'is_active')
    list_filter = ('page', 'is_active')

    @admin.display(description='Photo')
    def photo_thumb(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width:34px;height:34px;border-radius:8px;object-fit:cover;border:1px solid #1A1A1A;"/>', obj.photo.url)
        return format_html('<span class="avatar-thumb" style="width:34px;height:34px;">{}</span>', obj.name[:1].upper())

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'tag', 'price_display', 'duration', 'is_active', 'created_at')
    list_filter = ('is_active', 'tag')
    search_fields = ('title', 'description')
    prepopulated_fields = {'slug': ('title',)}
    list_editable = ('is_active', 'tag')

    @admin.display(description='Price')
    def price_display(self, obj):
        return f"SLe {obj.price}"

    @admin.display(description='Image')
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:48px;height:32px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:32px;border-radius:6px;">—</span>')

class WhyChooseInline(admin.TabularInline):
    model = WhyChooseReason
    extra = 1
    ordering = ('order',)

@admin.register(WhyChooseReason)
class WhyChooseReasonAdmin(admin.ModelAdmin):
    list_display = ('title', 'icon_preview', 'hero', 'order', 'created_at')
    list_filter = ('hero',)
    search_fields = ('title',)
    ordering = ('order', 'title')
    list_editable = ('order',)

    @admin.display(description='Icon')
    def icon_preview(self, obj):
        return format_html('<div class="material-icons" style="color:{}; font-size:20px;">{}</div>', obj.icon_color, obj.icon)

@admin.register(ProgramHero)
class ProgramHeroAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'reasons_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [WhyChooseInline]

    @admin.display(description='Banner')
    def thumb(self, obj):
        if obj.banner_image:
            return format_html('<img src="{}" style="width:60px;height:34px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.banner_image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:60px;height:34px;border-radius:6px;">—</span>')

    @admin.display(description='Reasons')
    def reasons_count(self, obj):
        return obj.reasons.count()

class ContactCardInline(admin.TabularInline):
    model = ContactCard
    extra = 1
    ordering = ('order',)

class FaqInline(admin.TabularInline):
    model = Faq
    extra = 1
    ordering = ('order',)

@admin.register(ContactPage)
class ContactPageAdmin(admin.ModelAdmin):
    list_display = ('hero_thumb', 'hero_title', 'cards_count', 'faqs_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [ContactCardInline, FaqInline]
    fieldsets = (
        ('Hero Section', {'fields': ('hero_title', 'hero_subtitle', 'hero_image', 'call_btn_text', 'call_btn_phone', 'consult_btn_text')}),
        ('Inquiry Form', {'fields': ('form_label', 'form_title', 'form_description', 'form_privacy', 'program_options')}),
        ('Main Campus & Dispatch', {'fields': ('campus_label', 'campus_title', 'campus_subtitle', 'campus_description', 'campus_address_line1', 'campus_address_line2', 'campus_directions_text', 'campus_map_url')}),
        ('Desk Services', {'fields': ('desk_label', 'desk_services')}),
        ('Service Coverage Areas', {'fields': ('service_areas_title', 'service_areas_description', 'service_areas', 'service_areas_note')}),
        ('Dual-Pedal Safety Fleet', {'fields': ('fleet_title', 'fleet_description')}),
        ('FAQ Header', {'fields': ('faq_label', 'faq_title', 'faq_description')}),
        ('Immediate Assistance CTA', {'fields': ('cta_label', 'cta_title', 'cta_description', 'cta_phone', 'cta_map_text')}),
        ('Settings', {'fields': ('is_active',)}),
    )

    @admin.display(description='Hero Image')
    def hero_thumb(self, obj):
        if obj.hero_image:
            return format_html('<img src="{}" style="width:60px;height:34px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.hero_image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:60px;height:34px;border-radius:6px;">—</span>')

    @admin.display(description='Cards')
    def cards_count(self, obj):
        return obj.cards.count()

    @admin.display(description='FAQs')
    def faqs_count(self, obj):
        return obj.faqs.count()

@admin.register(ContactCard)
class ContactCardAdmin(admin.ModelAdmin):
    list_display = ('icon_preview', 'title', 'label', 'page', 'order')
    list_filter = ('page',)
    list_editable = ('order',)

    @admin.display(description='Icon')
    def icon_preview(self, obj):
        return format_html('<div class="material-icons" style="color:#f99652; font-size:20px;">{}</div>', obj.icon)

@admin.register(Faq)
class FaqAdmin(admin.ModelAdmin):
    list_display = ('question', 'page', 'order')
    list_filter = ('page',)
    list_editable = ('order',)
    search_fields = ('question', 'answer')

@admin.register(ContactInquiry)
class ContactInquiryAdmin(admin.ModelAdmin):
    list_display = ('unread_badge', 'name', 'email', 'phone', 'program', 'contact_method', 'permit_badge', 'created_at')
    list_filter = ('contact_method', 'has_learner_permit', 'is_read', 'created_at')
    search_fields = ('name', 'email', 'phone', 'program', 'message')
    date_hierarchy = 'created_at'
    actions = ['mark_as_read', 'mark_as_unread']

    @admin.display(description='Status')
    def unread_badge(self, obj):
        if not obj.is_read:
            return format_html('<span style="display:inline-block;background:#f99652;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">NEW</span>')
        return format_html('<span style="color:#6b6573;font-weight:600;">Read</span>')

    @admin.display(description='Permit')
    def permit_badge(self, obj):
        return "Yes" if obj.has_learner_permit else "No"

    @admin.action(description="Mark selected as read")
    def mark_as_read(self, request, queryset):
        queryset.update(is_read=True)

    @admin.action(description="Mark selected as unread")
    def mark_as_unread(self, request, queryset):
        queryset.update(is_read=False)

@admin.register(ContactInfo)
class ContactInfoAdmin(admin.ModelAdmin):
    list_display = ('email', 'phone', 'updated_at')
    search_fields = ('email', 'phone')

@admin.register(Instructor)
class InstructorAdmin(admin.ModelAdmin):
    list_display = ('photo_thumb', 'name', 'specialty', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name', 'specialty')
    inlines = [InstructorGalleryInline]

    @admin.display(description='Photo')
    def photo_thumb(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1.5px solid #1A1A1A;"/>', obj.photo.url)
        return format_html('<span class="avatar-thumb" style="width:28px;height:28px;">{}</span>', obj.name[:1].upper())

admin.site.register(InstructorGallery)

@admin.register(Statistic)
class StatisticAdmin(admin.ModelAdmin):
    list_display = ('__str__', 'first_time_pass_rate', 'years_experience', 'confident_drivers', 'average_rating', 'updated_at')
    list_editable = ('first_time_pass_rate', 'years_experience', 'confident_drivers', 'average_rating')

class FooterLinkInline(admin.TabularInline):
    model = FooterLink
    extra = 1
    ordering = ('order',)

class FooterSocialInline(admin.TabularInline):
    model = FooterSocial
    extra = 1
    ordering = ('order',)

@admin.register(SiteFooter)
class SiteFooterAdmin(admin.ModelAdmin):
    list_display = ('logo_thumb', 'phone', 'email', 'links_count', 'socials_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [FooterLinkInline, FooterSocialInline]
    fieldsets = (
        ('Brand', {'fields': ('logo', 'description')}),
        ('Contact Details', {'fields': ('contact_title', 'phone', 'email', 'address', 'hours')}),
        ('Quick Links', {'fields': ('quick_links_title',)}),
        ('Social Media Links', {'fields': ('social_links_title',)}),
        ('Bottom Bar', {'fields': ('bottom_text',)}),
        ('Settings', {'fields': ('is_active',)}),
    )

    @admin.display(description='Logo')
    def logo_thumb(self, obj):
        if obj.logo:
            return format_html('<img src="{}" style="width:48px;height:32px;object-fit:contain;border-radius:4px;border:1px solid #1A1A1A;"/>', obj.logo.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:32px;">—</span>')

    @admin.display(description='Links')
    def links_count(self, obj):
        return obj.links.count()

    @admin.display(description='Socials')
    def socials_count(self, obj):
        return obj.socials.count()

    def has_add_permission(self, request):
        return not SiteFooter.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

@admin.register(FooterLink)
class FooterLinkAdmin(admin.ModelAdmin):
    list_display = ('title', 'url', 'footer', 'order', 'is_active')
    list_filter = ('footer', 'is_active')
    list_editable = ('order', 'is_active')
    search_fields = ('title', 'url')

@admin.register(FooterSocial)
class FooterSocialAdmin(admin.ModelAdmin):
    list_display = ('icon_thumb', 'name', 'material_icon', 'footer', 'order', 'is_active')
    list_filter = ('footer', 'is_active')
    list_editable = ('order', 'is_active')
    search_fields = ('name', 'url')

    @admin.display(description='Icon')
    def icon_thumb(self, obj):
        if obj.icon:
            return format_html('<img src="{}" style="width:30px;height:30px;object-fit:contain;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.icon.url)
        return format_html('<div class="material-icons" style="color:#f99652; font-size:20px;">{}</div>', obj.material_icon or 'share')

class GalleryItemInline(admin.TabularInline):
    model = GalleryItem
    extra = 1
    ordering = ('order',)
    fields = ('category', 'image', 'is_video', 'video', 'video_url', 'duration', 'title', 'description', 'alt', 'order', 'is_active')

@admin.register(GalleryHero)
class GalleryHeroAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'items_count', 'is_active', 'updated_at')
    list_editable = ('is_active',)
    inlines = [GalleryItemInline]
    fieldsets = (
        ('Hero Section', {'fields': ('label', 'title', 'description', 'image')}),
        ('Settings', {'fields': ('is_active',)}),
    )

    @admin.display(description='Hero Image')
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:60px;height:34px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:60px;height:34px;border-radius:6px;">—</span>')

    @admin.display(description='Media')
    def items_count(self, obj):
        return obj.items.count()

@admin.register(GalleryItem)
class GalleryItemAdmin(admin.ModelAdmin):
    list_display = ('media_thumb', 'title', 'category', 'media_type_badge', 'duration', 'order', 'is_active')
    list_filter = ('category', 'is_video', 'is_active')
    list_editable = ('order', 'is_active')
    search_fields = ('title', 'description', 'alt')
    list_display_links = ('media_thumb', 'title')

    @admin.display(description='Media')
    def media_thumb(self, obj):
        if obj.image:
            inner = format_html('<img src="{}" style="width:64px;height:44px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        else:
            inner = format_html('<span class="avatar-thumb placeholder" style="width:64px;height:44px;border-radius:6px;">—</span>')
        badge = ('<span class="material-icons" style="position:absolute;right:-7px;bottom:-7px;font-size:18px;color:#f99652;background:#141414;border-radius:50%;padding:2px;border:1px solid #f99652;">play_circle</span>' if obj.is_video else '')
        return format_html('<div style="position:relative;display:inline-block;">{}{}</div>', inner, format_html(badge))

    @admin.display(description='Type')
    def media_type_badge(self, obj):
        if obj.is_video:
            return format_html('<span style="display:inline-block;background:#f99652;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">VIDEO</span>')
        return format_html('<span style="color:#6b6573;font-weight:600;">Photo</span>')


class TranslationInline(admin.TabularInline):
    model = Translation
    extra = 0
    fields = ('namespace', 'key', 'value', 'is_auto')
    ordering = ('namespace', 'key')


@admin.register(Language)
class LanguageAdmin(admin.ModelAdmin):
    list_display = ('flag', 'code', 'name', 'native_name', 'direction', 'is_active', 'is_default', 'order', 'translations_count')
    list_filter = ('is_active', 'is_default', 'direction')
    search_fields = ('code', 'name', 'native_name')
    list_editable = ('is_active', 'is_default', 'order')
    inlines = [TranslationInline]
    ordering = ('order', 'name')

    @admin.display(description='Translations')
    def translations_count(self, obj):
        return obj.translations.count()


@admin.register(Translation)
class TranslationAdmin(admin.ModelAdmin):
    list_display = ('key', 'namespace', 'language', 'value_preview', 'is_auto', 'updated_at')
    list_filter = ('namespace', 'language', 'is_auto')
    search_fields = ('key', 'value', 'namespace')
    list_editable = ('is_auto',)

    @admin.display(description='Value')
    def value_preview(self, obj):
        return (obj.value[:60] + '...') if len(obj.value) > 60 else obj.value


@admin.register(Schedule)
class ScheduleAdmin(admin.ModelAdmin):
    list_display = ('title', 'student_name', 'instructor', 'course', 'date', 'time_range', 'period', 'status', 'day_label')
    list_filter = ('status', 'period', 'is_recurring', 'date')
    search_fields = ('title', 'student_name', 'student_phone', 'description')
    list_editable = ('status',)
    date_hierarchy = 'date'
    ordering = ('date', 'start_time')
    fieldsets = (
        ('Booking', {'fields': ('title', 'description', 'course', 'instructor', 'student_name', 'student_phone', 'student_application', 'location', 'vehicle')}),
        ('Schedule — Date & Precise Time', {'fields': ('date', 'start_time', 'end_time', 'duration_minutes', 'hour', 'minute', 'second', 'day_of_week', 'days', 'period', 'is_recurring', 'recurrence_rule')}),
        ('Status & Style', {'fields': ('status', 'color')}),
    )
    readonly_fields = ('hour', 'minute', 'second', 'day_of_week', 'duration_minutes')

    @admin.display(description='Time')
    def time_range(self, obj):
        return f"{obj.start_time.strftime('%H:%M:%S')} → {obj.end_time.strftime('%H:%M:%S')}"

    @admin.display(description='Status')
    def status_badge(self, obj):
        colors = {'scheduled':'#f99652','in_progress':'#7c3aed','completed':'#0f5132','cancelled':'#b42318','no_show':'#6b7280','rescheduled':'#964905'}
        c = colors.get(obj.status, '#6b7280')
        return format_html('<span style="background:{};color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">{}</span>', c, obj.get_status_display())

    @admin.display(description='Day')
    def day_label(self, obj):
        return obj.get_day_of_week_display() if obj.day_of_week is not None else '—'


@admin.register(PinToken)
class PinTokenAdmin(admin.ModelAdmin):
    list_display = ('code', 'purpose', 'status', 'assigned_to', 'expires_at', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('code', 'purpose', 'assigned_to')
    readonly_fields = ('created_at', 'updated_at', 'used_at')
    actions = ['mark_used', 'mark_unused']

    @admin.action(description="Mark selected PINs as used")
    def mark_used(self, request, queryset):
        from django.utils import timezone
        updated = queryset.filter(status='unused').update(status='used', used_at=timezone.now())
        self.message_user(request, f'{updated} PIN(s) marked as used.')

    @admin.action(description="Mark selected PINs as unused")
    def mark_unused(self, request, queryset):
        updated = queryset.update(status='unused', used_at=None)
        self.message_user(request, f'{updated} PIN(s) marked as unused.')


@admin.register(Certificate)
class CertificateAdmin(admin.ModelAdmin):
    list_display = ('certificate_number', 'student_name', 'course_name', 'completed_at', 'status', 'assigned_at', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('certificate_number', 'student_name', 'application_number', 'email')
    readonly_fields = ('certificate_number', 'created_at', 'assigned_at')
    actions = ['assign_selected']

    @admin.action(description="Assign selected certificates to students (emails them)")
    def assign_selected(self, request, queryset):
        from django.utils import timezone
        from config.email_utils import send_certificate_ready_mail
        n = 0
        for c in queryset.filter(status='generated'):
            c.status = 'assigned'
            c.assigned_at = timezone.now()
            c.save(update_fields=['status', 'assigned_at'])
            if c.email:
                try:
                    send_certificate_ready_mail(c.email, c.student_name, c.certificate_number, c.course_name)
                except Exception:
                    pass
            n += 1
        self.message_user(request, f'{n} certificate(s) assigned and emailed.')


@admin.register(CertificateTemplate)
class CertificateTemplateAdmin(admin.ModelAdmin):
    list_display = ('title', 'signatory_name', 'border_style', 'updated_at')


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ('logo_thumb', 'name', 'pay_number', 'pay_name', 'is_active', 'order', 'updated_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'pay_number', 'pay_name')
    list_editable = ('pay_number', 'is_active', 'order')

    @admin.display(description='Logo')
    def logo_thumb(self, obj):
        if obj.logo:
            return format_html('<img src="{}" style="width:48px;height:32px;object-fit:contain;border:1px solid #1A1A1A;border-radius:6px;"/>', obj.logo.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:32px;border-radius:6px;">—</span>')


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('application', 'method_name', 'amount_paid', 'payer_phone', 'status', 'reference', 'created_at')
    list_filter = ('status', 'method_name', 'created_at')
    search_fields = ('application__surname', 'application__other_names', 'application__application_number', 'reference', 'payer_phone')
    readonly_fields = ('created_at', 'updated_at', 'verified_at')
    date_hierarchy = 'created_at'
