from django.contrib import admin
from .models import LandingPage, PageSection, TeamMember


class PageSectionInline(admin.StackedInline):
    model = PageSection
    extra = 0
    ordering = ['order']
    fieldsets = (
        (None, {
            'fields': (
                'section_type', 'title', 'subtitle', 'order', 'is_visible',
            ),
        }),
        ('Content', {
            'classes': ('collapse',),
            'fields': ('content', 'background_image', 'config'),
        }),
    )


class TeamMemberInline(admin.TabularInline):
    model = TeamMember
    extra = 0
    ordering = ['order']


@admin.register(LandingPage)
class LandingPageAdmin(admin.ModelAdmin):
    list_display = [
        'startup', 'slug', 'status', 'custom_domain',
        'published_at', 'updated_at',
    ]
    list_filter = ['status']
    search_fields = ['startup__name', 'slug', 'meta_title']
    prepopulated_fields = {'slug': ('meta_title',)}
    inlines = [PageSectionInline, TeamMemberInline]

    fieldsets = (
        (None, {
            'fields': ('startup', 'slug', 'status'),
        }),
        ('SEO', {
            'fields': ('meta_title', 'meta_description', 'meta_keywords', 'og_image'),
        }),
        ('Theme & Layout', {
            'classes': ('collapse',),
            'fields': ('theme', 'navbar_links', 'footer_text', 'analytics_id', 'custom_domain'),
        }),
    )
