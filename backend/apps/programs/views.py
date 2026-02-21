from django.utils import timezone
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsTenantAdmin, IsReviewer, IsStartupOwner
from .models import Program, Application
from .serializers import (
    ProgramSerializer,
    ProgramListSerializer,
    ApplicationSerializer,
    ApplicationCreateSerializer,
    ApplicationReviewSerializer,
    ApplicationDocumentSerializer,
)


class ProgramViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['program_type', 'status']
    search_fields = ['name', 'description']
    ordering_fields = ['start_date', 'application_deadline', 'created_at']

    def get_queryset(self):
        user = self.request.user
        qs = Program.objects.select_related('tenant')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role in ('STARTUP_OWNER', 'INVESTOR', 'VIEWER'):
            return qs.filter(status__in=['OPEN', 'IN_PROGRESS', 'COMPLETED'])
        if user.tenant:
            return qs.filter(tenant=user.tenant)
        return qs.filter(status='OPEN')

    def get_serializer_class(self):
        if self.action == 'list':
            return ProgramListSerializer
        return ProgramSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsTenantAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user,
            tenant=self.request.user.tenant,
        )


class ApplicationViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'program']
    ordering_fields = ['created_at', 'submitted_at']

    def get_queryset(self):
        user = self.request.user
        qs = Application.objects.select_related('startup', 'program', 'applicant')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'REVIEWER':
            return qs.exclude(status='DRAFT')
        if user.role == 'STARTUP_OWNER':
            return qs.filter(applicant=user)
        if user.tenant:
            return qs.filter(program__tenant=user.tenant)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'create':
            return ApplicationCreateSerializer
        return ApplicationSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [IsStartupOwner()]
        if self.action in ('update', 'partial_update'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(applicant=self.request.user)

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        application = self.get_object()
        if application.applicant != request.user:
            return Response(
                {'error': 'Not authorized.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if application.status != 'DRAFT':
            return Response(
                {'error': 'Already submitted.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        application.status = Application.Status.SUBMITTED
        application.submitted_at = timezone.now()
        application.save(update_fields=['status', 'submitted_at'])
        return Response(ApplicationSerializer(application).data)

    @action(detail=True, methods=['post'], permission_classes=[IsReviewer])
    def review(self, request, pk=None):
        application = self.get_object()
        serializer = ApplicationReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        application.status = serializer.validated_data['status']
        application.review_notes = serializer.validated_data.get('review_notes', '')
        application.reviewed_by = request.user
        application.reviewed_at = timezone.now()
        application.save(
            update_fields=['status', 'review_notes', 'reviewed_by', 'reviewed_at'],
        )
        return Response(ApplicationSerializer(application).data)

    @action(
        detail=True,
        methods=['post'],
        parser_classes=[MultiPartParser, FormParser],
    )
    def upload_document(self, request, pk=None):
        application = self.get_object()
        serializer = ApplicationDocumentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(application=application)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
