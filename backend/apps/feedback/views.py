from django.db.models import F
from django.utils import timezone
from rest_framework import viewsets, status, filters, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from .models import FeatureUpdate, Feedback, FeedbackVote, FeedbackComment
from .serializers import (
    FeatureUpdateSerializer,
    FeedbackSerializer,
    FeedbackCreateSerializer,
    FeedbackListSerializer,
    FeedbackAdminUpdateSerializer,
    FeedbackCommentSerializer,
)


# ───────────────────────────────────────────────────
# Feature Updates (changelog)
# ───────────────────────────────────────────────────

class PublicFeatureUpdateListView(generics.ListAPIView):
    """Public changelog visible to all users."""
    serializer_class = FeatureUpdateSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return FeatureUpdate.objects.filter(is_published=True)


class FeatureUpdateViewSet(viewsets.ModelViewSet):
    serializer_class = FeatureUpdateSerializer
    permission_classes = [IsPlatformAdmin]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['update_type', 'is_published']

    def get_queryset(self):
        return FeatureUpdate.objects.all()

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        update = self.get_object()
        update.is_published = True
        update.published_at = timezone.now()
        update.save(update_fields=['is_published', 'published_at'])
        return Response({'status': 'published'})


# ───────────────────────────────────────────────────
# Feedback
# ───────────────────────────────────────────────────

class FeedbackViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'priority', 'status']
    search_fields = ['title', 'description']
    ordering_fields = ['votes_count', 'created_at']

    def get_queryset(self):
        user = self.request.user
        qs = Feedback.objects.select_related('user').prefetch_related('comments')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        return qs.filter(is_public=True) | qs.filter(user=user)

    def get_serializer_class(self):
        if self.action == 'create':
            return FeedbackCreateSerializer
        if self.action == 'list':
            return FeedbackListSerializer
        return FeedbackSerializer

    def get_permissions(self):
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def vote(self, request, pk=None):
        feedback = self.get_object()
        _, created = FeedbackVote.objects.get_or_create(
            feedback=feedback, user=request.user,
        )
        if created:
            Feedback.objects.filter(pk=feedback.pk).update(
                votes_count=F('votes_count') + 1,
            )
            return Response({'status': 'voted'})
        return Response(
            {'status': 'already_voted'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=['post'])
    def unvote(self, request, pk=None):
        feedback = self.get_object()
        deleted, _ = FeedbackVote.objects.filter(
            feedback=feedback, user=request.user,
        ).delete()
        if deleted:
            Feedback.objects.filter(pk=feedback.pk).update(
                votes_count=F('votes_count') - 1,
            )
            return Response({'status': 'unvoted'})
        return Response(
            {'status': 'not_voted'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=['post'])
    def comment(self, request, pk=None):
        feedback = self.get_object()
        serializer = FeedbackCommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        is_admin = request.user.role in ('PLATFORM_ADMIN', 'TENANT_ADMIN')
        serializer.save(
            feedback=feedback,
            user=request.user,
            is_admin_reply=is_admin,
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def admin_update(self, request, pk=None):
        feedback = self.get_object()
        serializer = FeedbackAdminUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        feedback.status = data['status']
        feedback.responded_by = request.user
        update_fields = ['status', 'responded_by']

        if 'admin_response' in data and data['admin_response']:
            feedback.admin_response = data['admin_response']
            update_fields.append('admin_response')

        feedback.save(update_fields=update_fields)
        return Response(FeedbackSerializer(feedback, context={'request': request}).data)
