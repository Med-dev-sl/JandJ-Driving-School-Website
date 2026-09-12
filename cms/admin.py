from django.contrib import admin
from django.utils.html import format_html
from .models import HomeBanner, AboutPage, AboutPillar, AboutMentor, Course, ContactInfo, Instructor, InstructorGallery, Statistic, ProgramHero, WhyChooseReason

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
