from django.db import models


class TimeStampedModel(models.Model):
    """Abstract base providing created_at / updated_at timestamps."""
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class TenantAwareManager(models.Manager):
    def for_tenant(self, tenant):
        return self.get_queryset().filter(tenant=tenant)


class TenantAwareModel(TimeStampedModel):
    """Abstract base that ties every row to a Tenant."""
    tenant = models.ForeignKey(
        'tenants.Tenant',
        on_delete=models.CASCADE,
        related_name='%(class)s_set',
    )

    objects = TenantAwareManager()

    class Meta:
        abstract = True
