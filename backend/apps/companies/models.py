import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TenantAwareModel


class Company(TenantAwareModel):
    class CompanyType(models.TextChoices):
        RESIDENT = 'RESIDENT', 'Resident'
        NON_RESIDENT = 'NON_RESIDENT', 'Non-Resident'

    class CompanySize(models.TextChoices):
        MICRO = 'MICRO', 'Micro (1-10)'
        SMALL = 'SMALL', 'Small (11-50)'
        MEDIUM = 'MEDIUM', 'Medium (51-200)'
        LARGE = 'LARGE', 'Large (201-500)'
        ENTERPRISE = 'ENTERPRISE', 'Enterprise (500+)'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    tin = models.CharField(
        max_length=50, unique=True, verbose_name='Tax Identification Number',
    )
    company_type = models.CharField(max_length=15, choices=CompanyType.choices)
    size = models.CharField(max_length=15, choices=CompanySize.choices, blank=True)
    description = models.TextField(blank=True)
    industry = models.CharField(max_length=100)
    website = models.URLField(blank=True)
    logo = models.ImageField(upload_to='companies/logos/', blank=True, null=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default='Azerbaijan')
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)
    employee_count = models.PositiveIntegerField(default=0)
    annual_revenue = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
    )
    founded_year = models.PositiveIntegerField(null=True, blank=True)
    registration_number = models.CharField(max_length=100, blank=True)
    is_verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_companies',
    )
    services = models.JSONField(default=list, blank=True)
    certifications = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Companies'

    def __str__(self):
        return f'{self.name} ({self.get_company_type_display()})'


class CompanyDocument(models.Model):
    class DocumentType(models.TextChoices):
        LICENSE = 'LICENSE', 'License'
        CERTIFICATE = 'CERTIFICATE', 'Certificate'
        FINANCIAL_REPORT = 'FINANCIAL_REPORT', 'Financial Report'
        TAX_DOCUMENT = 'TAX_DOCUMENT', 'Tax Document'
        OTHER = 'OTHER', 'Other'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(
        Company, on_delete=models.CASCADE, related_name='documents',
    )
    document_type = models.CharField(max_length=20, choices=DocumentType.choices)
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='companies/documents/')
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.company.name} - {self.title}'
