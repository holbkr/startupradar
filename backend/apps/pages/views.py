from django.utils import timezone
from rest_framework import viewsets, status, filters, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin, IsStartupOwner
from .models import LandingPage, PageSection, TeamMember
from .serializers import (
    LandingPageSerializer,
    LandingPageListSerializer,
    PublicLandingPageSerializer,
    PageSectionSerializer,
    TeamMemberSerializer,
)


# ───────────────────────────────────────────────────
# PUBLIC endpoints (no authentication)
# ───────────────────────────────────────────────────

class PublicLandingPageListView(generics.ListAPIView):
    """Returns every published startup landing page (used for the main host catalogue)."""
    serializer_class = LandingPageListSerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['startup__name', 'meta_title']
    ordering_fields = ['updated_at', 'startup__name']

    def get_queryset(self):
        return (
            LandingPage.objects
            .filter(status=LandingPage.Status.PUBLISHED)
            .select_related('startup')
        )


class PublicLandingPageDetailView(generics.RetrieveAPIView):
    """Fetch one published landing page by slug — the frontend renders this."""
    serializer_class = PublicLandingPageSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def get_queryset(self):
        return (
            LandingPage.objects
            .filter(status=LandingPage.Status.PUBLISHED)
            .select_related('startup')
            .prefetch_related('sections', 'team_members')
        )


# ───────────────────────────────────────────────────
# ADMIN / AUTHENTICATED endpoints
# ───────────────────────────────────────────────────

class LandingPageViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['status']
    search_fields = ['startup__name', 'slug']

    def get_queryset(self):
        user = self.request.user
        qs = LandingPage.objects.select_related('startup').prefetch_related(
            'sections', 'team_members',
        )
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'STARTUP_OWNER':
            return qs.filter(startup__founder=user)
        if user.tenant:
            return qs.filter(startup__tenant=user.tenant)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'list':
            return LandingPageListSerializer
        return LandingPageSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'], permission_classes=[IsTenantAdmin])
    def publish(self, request, pk=None):
        page = self.get_object()
        page.status = LandingPage.Status.PUBLISHED
        page.published_by = request.user
        page.published_at = timezone.now()
        page.save(update_fields=['status', 'published_by', 'published_at'])
        return Response({'status': 'published'})

    @action(detail=True, methods=['post'])
    def unpublish(self, request, pk=None):
        page = self.get_object()
        page.status = LandingPage.Status.DRAFT
        page.save(update_fields=['status'])
        return Response({'status': 'unpublished'})


class PageSectionViewSet(viewsets.ModelViewSet):
    serializer_class = PageSectionSerializer

    def get_queryset(self):
        return PageSection.objects.filter(
            page_id=self.kwargs['page_pk'],
        )

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(page_id=self.kwargs['page_pk'])

    @action(detail=False, methods=['post'])
    def reorder(self, request, page_pk=None):
        """Accepts {"order": [{"id": "<uuid>", "order": 0}, ...]}"""
        items = request.data.get('order', [])
        for item in items:
            PageSection.objects.filter(
                id=item['id'], page_id=page_pk,
            ).update(order=item['order'])
        return Response({'status': 'reordered'})


class TeamMemberViewSet(viewsets.ModelViewSet):
    serializer_class = TeamMemberSerializer

    def get_queryset(self):
        return TeamMember.objects.filter(page_id=self.kwargs['page_pk'])

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(page_id=self.kwargs['page_pk'])
