import uuid
from django.db import models
from apps.core.models import TimeStampedModel


class KPI(TimeStampedModel):
    class Category(models.TextChoices):
        ECOSYSTEM = 'ECOSYSTEM', 'Ecosystem'
        STARTUP = 'STARTUP', 'Startup'
        INVESTMENT = 'INVESTMENT', 'Investment'
        PROGRAM = 'PROGRAM', 'Program'
        COMPANY = 'COMPANY', 'Company'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=15, choices=Category.choices)
    target_value = models.DecimalField(max_digits=15, decimal_places=2)
    current_value = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    unit = models.CharField(max_length=50, blank=True)
    period_start = models.DateField()
    period_end = models.DateField()
    tenant = models.ForeignKey(
        'tenants.Tenant',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='kpis',
    )

    class Meta:
        ordering = ['-period_start']
        verbose_name = 'KPI'
        verbose_name_plural = 'KPIs'

    def __str__(self):
        return self.name

    @property
    def achievement_rate(self):
        if self.target_value == 0:
            return 0
        return round(float(self.current_value / self.target_value) * 100, 2)
