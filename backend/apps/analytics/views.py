from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsTenantAdmin
from .models import KPI
from .serializers import KPISerializer
from .services import DashboardService


class KPIViewSet(viewsets.ModelViewSet):
    serializer_class = KPISerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['category']

    def get_queryset(self):
        user = self.request.user
        if user.role == 'PLATFORM_ADMIN':
            return KPI.objects.all()
        if user.tenant:
            return KPI.objects.filter(tenant=user.tenant)
        return KPI.objects.none()

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsTenantAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.user.tenant)


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tenant = (
            request.user.tenant
            if request.user.role != 'PLATFORM_ADMIN'
            else None
        )
        data = {
            'ecosystem': DashboardService.get_ecosystem_overview(tenant),
            'startups': DashboardService.get_startup_analytics(tenant),
            'investments': DashboardService.get_investment_analytics(tenant),
            'programs': DashboardService.get_program_analytics(tenant),
        }
        return Response(data)
