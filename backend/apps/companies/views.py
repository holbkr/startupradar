from django.utils import timezone
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import Company
from .serializers import (
    CompanySerializer,
    CompanyListSerializer,
    CompanyDocumentSerializer,
)


class CompanyViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['company_type', 'size', 'is_verified', 'country', 'industry']
    search_fields = ['name', 'description', 'industry', 'services']
    ordering_fields = ['name', 'created_at', 'employee_count']

    def get_queryset(self):
        user = self.request.user
        qs = Company.objects.select_related('tenant', 'verified_by')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.tenant:
            return qs.filter(tenant=user.tenant)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'list':
            return CompanyListSerializer
        return CompanySerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsTenantAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(tenant=self.request.user.tenant)

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def verify(self, request, pk=None):
        company = self.get_object()
        company.is_verified = True
        company.verified_at = timezone.now()
        company.verified_by = request.user
        company.save(update_fields=['is_verified', 'verified_at', 'verified_by'])
        return Response({'status': 'verified'})

    @action(
        detail=True,
        methods=['post'],
        parser_classes=[MultiPartParser, FormParser],
    )
    def upload_document(self, request, pk=None):
        company = self.get_object()
        serializer = CompanyDocumentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(company=company, uploaded_by=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def documents(self, request, pk=None):
        company = self.get_object()
        docs = company.documents.all()
        return Response(CompanyDocumentSerializer(docs, many=True).data)
