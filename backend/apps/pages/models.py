import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TimeStampedModel


class LandingPage(TimeStampedModel):
    """
    Each startup can have one public landing page.
    Admin configures theme, SEO meta, and toggles visibility.
    The frontend fetches this via the public (no-auth) endpoint
    and renders the page from JSON data.
    """

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        PUBLISHED = 'PUBLISHED', 'Published'
        ARCHIVED = 'ARCHIVED', 'Archived'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    startup = models.OneToOneField(
        'startups.Startup',
        on_delete=models.CASCADE,
        related_name='landing_page',
    )
    slug = models.SlugField(unique=True, help_text='URL path e.g. /startups/my-startup')
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.DRAFT,
    )
    custom_domain = models.CharField(
        max_length=255, blank=True,
        help_text='Optional custom domain for this landing page',
    )

    # SEO
    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.TextField(blank=True)
    meta_keywords = models.CharField(max_length=500, blank=True)
    og_image = models.ImageField(upload_to='pages/og/', blank=True, null=True)

    # Theme stored as JSON so the frontend can consume it
    theme = models.JSONField(
        default=dict, blank=True,
        help_text='{"primary_color":"#3B82F6","font":"Inter",...}',
    )

    # Global page-level config
    navbar_links = models.JSONField(
        default=list, blank=True,
        help_text='[{"label":"About","href":"#about"},...]',
    )
    footer_text = models.TextField(blank=True)
    analytics_id = models.CharField(
        max_length=100, blank=True,
        help_text='Google Analytics / Plausible tracking ID',
    )

    published_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
    )
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'Landing: {self.startup.name}'


class PageSection(TimeStampedModel):
    """
    One section (block) within a LandingPage.
    Admin adds/reorders sections from the Django admin
    to construct the page layout.
    """

    class SectionType(models.TextChoices):
        HERO = 'HERO', 'Hero Banner'
        ABOUT = 'ABOUT', 'About'
        TEAM = 'TEAM', 'Team Members'
        SERVICES = 'SERVICES', 'Services / Products'
        FEATURES = 'FEATURES', 'Features'
        TESTIMONIALS = 'TESTIMONIALS', 'Testimonials'
        STATS = 'STATS', 'Statistics / Metrics'
        GALLERY = 'GALLERY', 'Image Gallery'
        CTA = 'CTA', 'Call to Action'
        CONTACT = 'CONTACT', 'Contact Form'
        FAQ = 'FAQ', 'FAQ'
        PARTNERS = 'PARTNERS', 'Partners / Logos'
        TIMELINE = 'TIMELINE', 'Timeline / Roadmap'
        PRICING = 'PRICING', 'Pricing'
        CUSTOM_HTML = 'CUSTOM_HTML', 'Custom HTML'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    page = models.ForeignKey(
        LandingPage, on_delete=models.CASCADE, related_name='sections',
    )
    section_type = models.CharField(max_length=20, choices=SectionType.choices)
    title = models.CharField(max_length=255, blank=True)
    subtitle = models.CharField(max_length=500, blank=True)
    content = models.JSONField(
        default=dict, blank=True,
        help_text='Flexible JSON payload consumed by the frontend component',
    )
    background_image = models.ImageField(
        upload_to='pages/sections/', blank=True, null=True,
    )
    config = models.JSONField(
        default=dict, blank=True,
        help_text='Style overrides: {"bg_color":"#fff","text_color":"#000",...}',
    )
    order = models.PositiveIntegerField(default=0)
    is_visible = models.BooleanField(default=True)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f'{self.page.startup.name} – {self.get_section_type_display()} (#{self.order})'


class TeamMember(TimeStampedModel):
    """Reusable team-member entries linked to a landing page."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    page = models.ForeignKey(
        LandingPage, on_delete=models.CASCADE, related_name='team_members',
    )
    name = models.CharField(max_length=200)
    role = models.CharField(max_length=200)
    bio = models.TextField(blank=True)
    photo = models.ImageField(upload_to='pages/team/', blank=True, null=True)
    linkedin = models.URLField(blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f'{self.name} – {self.role}'
