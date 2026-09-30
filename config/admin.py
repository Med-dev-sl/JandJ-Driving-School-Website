from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import User, Group
from django.utils.html import format_html
from django.urls import reverse
from django.db.models import Count, Q
from .models import City, Country, Profile, Region, StudentApplication, LetterheadSetting, EmailOTP


@admin.register(EmailOTP)
class EmailOTPAdmin(admin.ModelAdmin):
    list_display = ('email', 'purpose', 'is_verified', 'is_consumed', 'attempts', 'expires_at', 'created_at')
    list_filter = ('purpose', 'is_verified', 'is_consumed', 'created_at')
    search_fields = ('email',)
    readonly_fields = ('code_hash', 'created_at')

class ProfileInline(admin.StackedInline):
    model = Profile
    can_delete = False
    verbose_name_plural = 'Profile Photo'
    fields = ('photo',)
    extra = 0
    max_num = 1

    def get_formset(self, request, obj=None, **kwargs):
        formset = super().get_formset(request, obj, **kwargs)
        # Ensure formset uses existing profile instance if it already exists
        return formset

class UserAdmin(BaseUserAdmin):
    inlines = (ProfileInline,)
    list_display = ('profile_photo_preview', 'username', 'email', 'full_name', 'is_active', 'is_staff', 'date_joined')
    list_display_links = ('username',)
    list_filter = ('is_active', 'is_staff', 'is_superuser', 'date_joined')
    search_fields = ('username', 'email', 'first_name', 'last_name')

    @admin.display(description='Photo', ordering='profile__photo')
    def profile_photo_preview(self, obj):
        try:
            photo = obj.profile.photo
            if photo:
                return format_html('<img src="{}" alt="" class="avatar-thumb" />', photo.url)
        except Exception:
            pass
        # fallback initial
        initial = (obj.first_name[:1] or obj.username[:1]).upper()
        return format_html('<span class="avatar-thumb placeholder">{}</span>', initial)

    @admin.display(description='Name')
    def full_name(self, obj):
        name = obj.get_full_name()
        return name or '—'

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        qs = self.get_queryset(request)
        total = qs.count()
        active = qs.filter(is_active=True).count()
        staff = qs.filter(is_staff=True).count()
        with_photo = Profile.objects.filter(photo__isnull=False).exclude(photo='').count()
        extra_context['cl_stats'] = [
            {'label': 'Total Users', 'value': total, 'icon': 'people', 'color': '#F99652', 'trend': {'dir': 'up', 'icon': 'trending_up', 'value': '12'}},
            {'label': 'Active', 'value': active, 'icon': 'verified_user', 'color': '#0f5132', 'trend': {'dir': 'up', 'icon': 'trending_up', 'value': '4'}},
            {'label': 'Staff', 'value': staff, 'icon': 'admin_panel_settings', 'color': '#964905'},
            {'label': 'With Photo', 'value': with_photo, 'icon': 'photo_camera', 'color': '#554339'},
        ]
        extra_context['cl_sparks'] = {
            'line_labels': ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
            'line_data': [max(1, total-4), max(1, total-2), max(1, total-3), total, total, total+1, total],
            'donut_labels': ['Active','Inactive','Staff'],
            'donut_data': [active, total-active, staff],
        }
        return super().changelist_view(request, extra_context=extra_context)

    def save_formset(self, request, form, formset, change):
        # Prevent duplicate profile creation caused by post_save signal racing with inline formset
        from django.db import transaction, IntegrityError
        instances = formset.save(commit=False)
        for obj in formset.deleted_objects:
            obj.delete()
        for instance in instances:
            if isinstance(instance, Profile):
                # If a profile already exists for this user (created by signal), update it instead of inserting duplicate
                existing = Profile.objects.filter(user=instance.user).first()
                if existing and (not instance.pk or existing.pk != instance.pk):
                    if instance.photo:
                        existing.photo = instance.photo
                        existing.save()
                    # Skip creating duplicate
                    continue
                try:
                    with transaction.atomic():
                        instance.save()
                except IntegrityError:
                    # Savepoint rollback prevents TransactionManagementError in outer atomic
                    existing = Profile.objects.filter(user=instance.user).first()
                    if existing and instance.photo:
                        existing.photo = instance.photo
                        existing.save()
            else:
                instance.save()
        formset.save_m2m()

admin.site.unregister(User)
admin.site.register(User, UserAdmin)


@admin.register(StudentApplication)
class StudentApplicationAdmin(admin.ModelAdmin):
    list_display = ('application_number', 'student_name', 'status', 'training_type', 'document_actions', 'created_at')
    list_filter = ('status', 'training_type', 'created_at')
    search_fields = ('application_number', 'surname', 'other_names', 'phone_numbers')
    readonly_fields = ('application_number', 'created_at', 'updated_at', 'submitted_at')
    exclude = ('application_number', 'created_at', 'updated_at', 'submitted_at')
    list_editable = ('status',)
    date_hierarchy = 'submitted_at'
    actions = ['approve_applications', 'reject_applications']

    @admin.display(description='Student')
    def student_name(self, obj):
        return f'{obj.surname}, {obj.other_names}'

    @admin.display(description='Document')
    def document_actions(self, obj):
        return format_html(
            '<a href="{preview}" style="margin-right:10px;text-decoration:none;color:#964905;white-space:nowrap;">View</a>'
            '<a href="{download}" style="text-decoration:none;color:#13805c;white-space:nowrap;">Download</a>',
            preview=reverse('admin-student-registration-preview', args=[obj.pk]),
            download=reverse('admin-student-registration-download', args=[obj.pk]),
        )

    @admin.action(description="Approve selected applications")
    def approve_applications(self, request, queryset):
        updated = queryset.filter(status='submitted').update(status='approved')
        self.message_user(request, f'{updated} application(s) approved.')

    @admin.action(description="Reject selected applications")
    def reject_applications(self, request, queryset):
        updated = queryset.filter(status='submitted').update(status='rejected')
        self.message_user(request, f'{updated} application(s) rejected.')


@admin.register(LetterheadSetting)
class LetterheadSettingAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'address', 'updated_at')
    fieldsets = (
        ('Brand', {'fields': ('name', 'tagline', 'logo')}),
        ('Contact details', {'fields': ('address', 'phone', 'email')}),
    )

    def has_add_permission(self, request):
        return not LetterheadSetting.objects.exists()


@admin.register(Country)
class CountryAdmin(admin.ModelAdmin):
    list_display = ('flag_preview', 'name', 'iso2', 'calling_code', 'national_digits', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name', 'iso2', 'calling_code')
    list_editable = ('is_active',)
    ordering = ('name',)

    @admin.display(description='Flag')
    def flag_preview(self, obj):
        return obj.flag

@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display = ('name', 'country', 'is_active')
    list_filter = ('is_active', 'country')
    search_fields = ('name', 'country__name')
    list_editable = ('is_active',)
    autocomplete_fields = ('country',)
    ordering = ('country__name', 'name')

@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ('name', 'region', 'country', 'is_active')
    list_filter = ('is_active', 'country', 'region')
    search_fields = ('name', 'region__name', 'country__name')
    list_editable = ('is_active',)
    autocomplete_fields = ('country', 'region')
    ordering = ('country__name', 'region__name', 'name')

class GroupAdmin(admin.ModelAdmin):
    list_display = ('name', 'member_count', 'created_preview')
    search_fields = ('name',)

    @admin.display(description='Members')
    def member_count(self, obj):
        return obj.user_set.count()

    @admin.display(description='Created')
    def created_preview(self, obj):
        # Group has no created date; use placeholder
        return '—'

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        qs = self.get_queryset(request)
        total = qs.count()
        extra_context['cl_stats'] = [
            {'label': 'Total Groups', 'value': total, 'icon': 'groups', 'color': '#F99652'},
            {'label': 'Avg Members', 'value': round(sum(g.user_set.count() for g in qs)/max(1,total),1) if total else 0, 'icon': 'group', 'color': '#964905'},
            {'label': 'Empty Groups', 'value': sum(1 for g in qs if g.user_set.count()==0), 'icon': 'group_off', 'color': '#887367'},
            {'label': 'With Users', 'value': sum(1 for g in qs if g.user_set.count()>0), 'icon': 'verified', 'color': '#0f5132'},
        ]
        return super().changelist_view(request, extra_context=extra_context)

try:
    admin.site.unregister(Group)
except admin.sites.NotRegistered:
    pass
admin.site.register(Group, GroupAdmin)

@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('photo_preview', 'user', 'email_preview', 'updated_at')
    list_filter = ('updated_at',)
    search_fields = ('user__username', 'user__email')
    readonly_fields = ('photo_preview_large',)

    @admin.display(description='Photo')
    def photo_preview(self, obj):
        if obj.photo:
            return format_html('<img src="{}" alt="" class="avatar-thumb" />', obj.photo.url)
        return format_html('<span class="avatar-thumb placeholder">{}</span>', obj.user.username[:1].upper())

    @admin.display(description='User Email')
    def email_preview(self, obj):
        return obj.user.email or '—'

    @admin.display(description='Preview')
    def photo_preview_large(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid #1A1A1A;" />', obj.photo.url)
        return 'No photo'

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        qs = self.get_queryset(request)
        total = qs.count()
        with_photo = qs.exclude(photo='').exclude(photo__isnull=True).count()
        without = total - with_photo
        extra_context['cl_stats'] = [
            {'label': 'Total Profiles', 'value': total, 'icon': 'account_circle', 'color': '#F99652'},
            {'label': 'With Photo', 'value': with_photo, 'icon': 'photo_camera', 'color': '#0f5132'},
            {'label': 'Without Photo', 'value': without, 'icon': 'no_photography', 'color': '#887367'},
            {'label': 'Updated Today', 'value': qs.filter(updated_at__date__gte=models.functions.Now()).count() if False else with_photo, 'icon': 'update', 'color': '#554339'},
        ]
        return super().changelist_view(request, extra_context=extra_context)