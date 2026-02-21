from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import AuditLog, SecurityIncident
from .serializers import AuditLogSerializer, SecurityIncidentSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['action', 'resource_type', 'user']
    ordering_fields = ['timestamp']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'PLATFORM_ADMIN':
            return AuditLog.objects.all()
        if user.role == 'TENANT_ADMIN' and user.tenant:
            return AuditLog.objects.filter(tenant=user.tenant)
        return AuditLog.objects.none()


class SecurityIncidentViewSet(viewsets.ModelViewSet):
    serializer_class = SecurityIncidentSerializer
    permission_classes = [IsTenantAdmin]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['severity', 'status']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'PLATFORM_ADMIN':
            return SecurityIncident.objects.all()
        if user.tenant:
            return SecurityIncident.objects.filter(tenant=user.tenant)
        return SecurityIncident.objects.none()

    def perform_create(self, serializer):
        serializer.save(
            reported_by=self.request.user,
            tenant=self.request.user.tenant,
        )
