from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsStartupOwner
from .models import Startup, StartupStageHistory
from .serializers import (
    StartupSerializer,
    StartupListSerializer,
    StartupCreateSerializer,
    StartupMetricSerializer,
)


class StartupViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['stage', 'industry', 'is_verified', 'country']
    search_fields = ['name', 'description', 'tags']
    ordering_fields = ['name', 'created_at', 'team_size']

    def get_queryset(self):
        user = self.request.user
        qs = Startup.objects.select_related('founder', 'tenant')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role in ('INVESTOR', 'REVIEWER'):
            return qs.filter(is_verified=True)
        if user.tenant:
            return qs.filter(tenant=user.tenant)
        return qs.filter(founder=user)

    def get_serializer_class(self):
        if self.action == 'list':
            return StartupListSerializer
        if self.action == 'create':
            return StartupCreateSerializer
        return StartupSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(
            founder=self.request.user,
            tenant=self.request.user.tenant,
        )

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def verify(self, request, pk=None):
        startup = self.get_object()
        startup.is_verified = True
        startup.save(update_fields=['is_verified'])
        return Response({'status': 'verified'})

    @action(detail=True, methods=['post'])
    def update_stage(self, request, pk=None):
        startup = self.get_object()
        new_stage = request.data.get('stage')
        notes = request.data.get('notes', '')

        if new_stage not in dict(Startup.Stage.choices):
            return Response(
                {'error': 'Invalid stage.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        old_stage = startup.stage
        if old_stage == new_stage:
            return Response(
                {'error': 'Stage unchanged.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        StartupStageHistory.objects.create(
            startup=startup,
            from_stage=old_stage,
            to_stage=new_stage,
            changed_by=request.user,
            notes=notes,
        )
        startup.stage = new_stage
        startup.save(update_fields=['stage'])
        return Response(StartupSerializer(startup).data)

    @action(detail=True, methods=['get', 'post'])
    def metrics(self, request, pk=None):
        startup = self.get_object()

        if request.method == 'GET':
            metrics = startup.metrics.all()
            return Response(StartupMetricSerializer(metrics, many=True).data)

        serializer = StartupMetricSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(startup=startup)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
