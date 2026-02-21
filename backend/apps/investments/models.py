import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TenantAwareModel, TimeStampedModel
from apps.core.encryption import encrypt_field, decrypt_field


class Fund(TenantAwareModel):
    class FundType(models.TextChoices):
        VC = 'VC', 'Venture Capital'
        ANGEL = 'ANGEL', 'Angel Fund'
        PE = 'PE', 'Private Equity'
        GOVERNMENT = 'GOVERNMENT', 'Government Fund'
        CORPORATE = 'CORPORATE', 'Corporate Venture'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    fund_type = models.CharField(max_length=15, choices=FundType.choices)
    description = models.TextField(blank=True)
    total_capital = models.DecimalField(max_digits=15, decimal_places=2)
    available_capital = models.DecimalField(max_digits=15, decimal_places=2)
    focus_industries = models.JSONField(default=list, blank=True)
    focus_stages = models.JSONField(default=list, blank=True)
    min_investment = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
    )
    max_investment = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
    )
    website = models.URLField(blank=True)
    logo = models.ImageField(upload_to='funds/logos/', blank=True, null=True)
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='managed_funds',
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

    @property
    def invested_capital(self):
        return self.total_capital - self.available_capital


class InvestmentOpportunity(TimeStampedModel):
    class Status(models.TextChoices):
        OPEN = 'OPEN', 'Open'
        UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
        DUE_DILIGENCE = 'DUE_DILIGENCE', 'Due Diligence'
        NEGOTIATION = 'NEGOTIATION', 'Negotiation'
        CLOSED = 'CLOSED', 'Closed'
        REJECTED = 'REJECTED', 'Rejected'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    startup = models.ForeignKey(
        'startups.Startup',
        on_delete=models.CASCADE,
        related_name='investment_opportunities',
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    amount_requested = models.DecimalField(max_digits=15, decimal_places=2)
    equity_offered = models.DecimalField(max_digits=5, decimal_places=2)
    valuation = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
    )
    round_type = models.CharField(max_length=50, blank=True)
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.OPEN,
    )
    pitch_deck = models.FileField(
        upload_to='investments/pitch_decks/', blank=True, null=True,
    )
    closing_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Investment opportunities'

    def __str__(self):
        return f'{self.startup.name} - {self.title}'


class Investment(TimeStampedModel):
    class Status(models.TextChoices):
        PLEDGED = 'PLEDGED', 'Pledged'
        COMPLETED = 'COMPLETED', 'Completed'
        CANCELLED = 'CANCELLED', 'Cancelled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    fund = models.ForeignKey(
        Fund, on_delete=models.CASCADE, related_name='investments',
    )
    opportunity = models.ForeignKey(
        InvestmentOpportunity,
        on_delete=models.CASCADE,
        related_name='investments',
        null=True,
        blank=True,
    )
    startup = models.ForeignKey(
        'startups.Startup',
        on_delete=models.CASCADE,
        related_name='received_investments',
    )
    amount = models.DecimalField(max_digits=15, decimal_places=2)
    equity_percentage = models.DecimalField(max_digits=5, decimal_places=2)
    round_type = models.CharField(max_length=50)
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.PLEDGED,
    )
    investment_date = models.DateField()
    notes = models.TextField(blank=True)
    _encrypted_terms = models.TextField(blank=True, db_column='encrypted_terms')

    class Meta:
        ordering = ['-investment_date']

    def __str__(self):
        return f'{self.fund.name} -> {self.startup.name} ({self.amount})'

    @property
    def terms(self):
        if self._encrypted_terms:
            return decrypt_field(self._encrypted_terms)
        return ''

    @terms.setter
    def terms(self, value):
        if value:
            self._encrypted_terms = encrypt_field(value)
        else:
            self._encrypted_terms = ''
