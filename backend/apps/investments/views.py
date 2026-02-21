from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsInvestor, IsStartupOwner
from .models import Fund, InvestmentOpportunity, Investment
from .serializers import (
    FundSerializer,
    FundListSerializer,
    InvestmentOpportunitySerializer,
    InvestmentSerializer,
)


class FundViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['fund_type', 'is_active']
    search_fields = ['name', 'description']

    def get_queryset(self):
        user = self.request.user
        qs = Fund.objects.select_related('tenant', 'manager')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'INVESTOR' and user.tenant:
            return qs.filter(tenant=user.tenant)
        return qs.filter(is_active=True)

    def get_serializer_class(self):
        if self.action == 'list':
            return FundListSerializer
        return FundSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsInvestor()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(
            manager=self.request.user,
            tenant=self.request.user.tenant,
        )


class InvestmentOpportunityViewSet(viewsets.ModelViewSet):
    serializer_class = InvestmentOpportunitySerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'round_type']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'amount_requested']

    def get_queryset(self):
        user = self.request.user
        qs = InvestmentOpportunity.objects.select_related('startup')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'INVESTOR':
            return qs.filter(
                status__in=['OPEN', 'UNDER_REVIEW', 'DUE_DILIGENCE', 'NEGOTIATION'],
            )
        if user.role == 'STARTUP_OWNER':
            return qs.filter(startup__founder=user)
        return qs.filter(status='OPEN')

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]


class InvestmentViewSet(viewsets.ModelViewSet):
    serializer_class = InvestmentSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'round_type', 'fund']
    ordering_fields = ['investment_date', 'amount']

    def get_queryset(self):
        user = self.request.user
        qs = Investment.objects.select_related('fund', 'startup')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'INVESTOR' and user.tenant:
            return qs.filter(fund__tenant=user.tenant)
        if user.role == 'STARTUP_OWNER':
            return qs.filter(startup__founder=user)
        return qs.none()

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update'):
            return [IsInvestor()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'], permission_classes=[IsInvestor])
    def complete(self, request, pk=None):
        investment = self.get_object()
        investment.status = Investment.Status.COMPLETED
        investment.save(update_fields=['status'])

        fund = investment.fund
        fund.available_capital -= investment.amount
        fund.save(update_fields=['available_capital'])

        return Response(InvestmentSerializer(investment).data)
