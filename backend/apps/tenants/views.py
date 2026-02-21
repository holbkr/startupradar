from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import Tenant
from .serializers import TenantSerializer, TenantListSerializer


class TenantViewSet(viewsets.ModelViewSet):
    queryset = Tenant.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return TenantListSerializer
        return TenantSerializer

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsPlatformAdmin()]
        if self.action in ('update', 'partial_update'):
            return [IsTenantAdmin()]
        return [IsTenantAdmin()]

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def activate(self, request, pk=None):
        tenant = self.get_object()
        tenant.is_active = True
        tenant.save(update_fields=['is_active'])
        return Response({'status': 'activated'})

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def deactivate(self, request, pk=None):
        tenant = self.get_object()
        tenant.is_active = False
        tenant.save(update_fields=['is_active'])
        return Response({'status': 'deactivated'})
