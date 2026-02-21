import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TenantAwareModel, TimeStampedModel


class Startup(TenantAwareModel):
    class Stage(models.TextChoices):
        IDEA = 'IDEA', 'Idea'
        MVP = 'MVP', 'MVP'
        SEED = 'SEED', 'Seed'
        EARLY = 'EARLY', 'Early Stage'
        GROWTH = 'GROWTH', 'Growth'
        SCALE = 'SCALE', 'Scale'
        MATURE = 'MATURE', 'Mature'

    class Industry(models.TextChoices):
        FINTECH = 'FINTECH', 'FinTech'
        HEALTHTECH = 'HEALTHTECH', 'HealthTech'
        EDTECH = 'EDTECH', 'EdTech'
        AGRITECH = 'AGRITECH', 'AgriTech'
        AI_ML = 'AI_ML', 'AI / ML'
        IOT = 'IOT', 'IoT'
        ECOMMERCE = 'ECOMMERCE', 'E-Commerce'
        SAAS = 'SAAS', 'SaaS'
        CYBERSECURITY = 'CYBERSECURITY', 'Cybersecurity'
        CLEANTECH = 'CLEANTECH', 'CleanTech'
        OTHER = 'OTHER', 'Other'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    stage = models.CharField(max_length=10, choices=Stage.choices, default=Stage.IDEA)
    industry = models.CharField(max_length=20, choices=Industry.choices)
    website = models.URLField(blank=True)
    logo = models.ImageField(upload_to='startups/logos/', blank=True, null=True)
    founded_date = models.DateField(null=True, blank=True)
    founder = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='founded_startups',
    )
    team_size = models.PositiveIntegerField(default=1)
    pitch_deck = models.FileField(upload_to='startups/pitch_decks/', blank=True, null=True)
    city = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default='Azerbaijan')
    is_verified = models.BooleanField(default=False)
    tags = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class StartupStageHistory(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    startup = models.ForeignKey(
        Startup, on_delete=models.CASCADE, related_name='stage_history',
    )
    from_stage = models.CharField(max_length=10, choices=Startup.Stage.choices)
    to_stage = models.CharField(max_length=10, choices=Startup.Stage.choices)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Startup stage histories'


class StartupMetric(TimeStampedModel):
    class MetricType(models.TextChoices):
        REVENUE = 'REVENUE', 'Revenue'
        USERS = 'USERS', 'Users'
        MRR = 'MRR', 'Monthly Recurring Revenue'
        ARR = 'ARR', 'Annual Recurring Revenue'
        BURN_RATE = 'BURN_RATE', 'Burn Rate'
        RUNWAY = 'RUNWAY', 'Runway (months)'
        EMPLOYEES = 'EMPLOYEES', 'Employees'
        CUSTOM = 'CUSTOM', 'Custom'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    startup = models.ForeignKey(
        Startup, on_delete=models.CASCADE, related_name='metrics',
    )
    metric_type = models.CharField(max_length=20, choices=MetricType.choices)
    custom_name = models.CharField(max_length=100, blank=True)
    value = models.DecimalField(max_digits=15, decimal_places=2)
    date = models.DateField()

    class Meta:
        ordering = ['-date']
        unique_together = ['startup', 'metric_type', 'date']
