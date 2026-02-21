import uuid
from django.db import models
from apps.core.models import TimeStampedModel


class Tenant(TimeStampedModel):
    class TenantType(models.TextChoices):
        GOVERNMENT = 'GOVERNMENT', 'Government'
        STARTUP = 'STARTUP', 'Startup'
        COMPANY = 'COMPANY', 'IT Company'
        FUND = 'FUND', 'Investment Fund'
        ACCELERATOR = 'ACCELERATOR', 'Accelerator'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    type = models.CharField(max_length=20, choices=TenantType.choices)
    domain = models.CharField(max_length=255, blank=True, null=True, unique=True)
    logo = models.ImageField(upload_to='tenants/logos/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    settings = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name
