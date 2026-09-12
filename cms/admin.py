from django.contrib import admin
from django.utils.html import format_html
from .models import HomeBanner, AboutContent, Course, ContactInfo, Instructor, InstructorGallery, Statistic, ProgramHero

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

@admin.register(AboutContent)
class AboutContentAdmin(admin.ModelAdmin):
    list_display = ('title', 'updated_at')
    search_fields = ('title',)

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ('thumb', 'title', 'tag', 'price', 'duration', 'is_active', 'created_at')
    list_filter = ('is_active', 'tag')
    search_fields = ('title', 'description')
    prepopulated_fields = {'slug': ('title',)}
    list_editable = ('is_active', 'price', 'tag')

    @admin.display(description='Image')
    def thumb(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:48px;height:32px;object-fit:cover;border-radius:6px;border:1px solid #1A1A1A;"/>', obj.image.url)
        return format_html('<span class="avatar-thumb placeholder" style="width:48px;height:32px;border-radius:6px;">—</span>')

@admin.register(ProgramHero)
class ProgramHeroAdmin(admin.ModelAdmin):
    list_display = ('title', 'is_active', 'updated_at')
    list_editable = ('is_active',)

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
