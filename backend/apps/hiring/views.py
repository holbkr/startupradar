from rest_framework import viewsets, status, filters, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend

from apps.core.permissions import IsPlatformAdmin, IsStartupOwner, IsTenantMember
from .models import JobPosting, JobApplication, InterviewNote
from .serializers import (
    JobPostingSerializer,
    JobPostingListSerializer,
    PublicJobPostingSerializer,
    JobApplicationSerializer,
    JobApplicationPublicSerializer,
    ApplicationStatusUpdateSerializer,
    InterviewNoteSerializer,
)
from .services import HiringDashboardService


# ───────────────────────────────────────────────────
# PUBLIC endpoints
# ───────────────────────────────────────────────────

class PublicJobListView(generics.ListAPIView):
    """All open jobs — used on the main careers page."""
    serializer_class = PublicJobPostingSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['job_type', 'experience_level', 'is_remote']
    search_fields = ['title', 'description', 'skills_required', 'startup__name']
    ordering_fields = ['created_at', 'deadline']

    def get_queryset(self):
        return (
            JobPosting.objects
            .filter(status=JobPosting.Status.OPEN)
            .select_related('startup')
        )


class PublicJobDetailView(generics.RetrieveAPIView):
    serializer_class = PublicJobPostingSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'

    def get_queryset(self):
        return (
            JobPosting.objects
            .filter(status=JobPosting.Status.OPEN)
            .select_related('startup')
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        JobPosting.objects.filter(pk=instance.pk).update(
            views_count=instance.views_count + 1,
        )
        return super().retrieve(request, *args, **kwargs)


class PublicJobApplyView(generics.CreateAPIView):
    """Candidates apply here — no authentication required."""
    serializer_class = JobApplicationPublicSerializer
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def create(self, request, slug=None):
        try:
            job = JobPosting.objects.get(slug=slug, status=JobPosting.Status.OPEN)
        except JobPosting.DoesNotExist:
            return Response(
                {'error': 'Job not found or closed.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(
            job=job,
            applicant_user=request.user if request.user.is_authenticated else None,
        )
        return Response(
            {'message': 'Application submitted successfully.'},
            status=status.HTTP_201_CREATED,
        )


# ───────────────────────────────────────────────────
# AUTHENTICATED — Startup hiring management
# ───────────────────────────────────────────────────

class JobPostingViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'job_type', 'experience_level', 'startup']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'deadline', 'views_count']

    def get_queryset(self):
        user = self.request.user
        qs = JobPosting.objects.select_related('startup', 'posted_by')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'STARTUP_OWNER':
            return qs.filter(startup__founder=user)
        if user.tenant:
            return qs.filter(tenant=user.tenant)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'list':
            return JobPostingListSerializer
        return JobPostingSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsStartupOwner()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(
            posted_by=self.request.user,
            tenant=self.request.user.tenant,
        )

    @action(detail=True, methods=['post'])
    def open(self, request, pk=None):
        job = self.get_object()
        job.status = JobPosting.Status.OPEN
        job.save(update_fields=['status'])
        return Response({'status': 'opened'})

    @action(detail=True, methods=['post'])
    def close(self, request, pk=None):
        job = self.get_object()
        job.status = JobPosting.Status.CLOSED
        job.save(update_fields=['status'])
        return Response({'status': 'closed'})


class JobApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = JobApplicationSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'job']
    ordering_fields = ['created_at', 'rating']
    http_method_names = ['get', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        user = self.request.user
        qs = JobApplication.objects.select_related(
            'job', 'job__startup', 'reviewed_by',
        ).prefetch_related('interview_notes')
        if user.role == 'PLATFORM_ADMIN':
            return qs
        if user.role == 'STARTUP_OWNER':
            return qs.filter(job__startup__founder=user)
        if user.tenant:
            return qs.filter(job__tenant=user.tenant)
        return qs.none()

    def get_permissions(self):
        return [IsStartupOwner()]

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        application = self.get_object()
        serializer = ApplicationStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        application.status = data['status']
        application.reviewed_by = request.user
        update_fields = ['status', 'reviewed_by']

        if 'review_notes' in data:
            application.review_notes = data['review_notes']
            update_fields.append('review_notes')
        if 'rating' in data:
            application.rating = data['rating']
            update_fields.append('rating')
        if 'interview_date' in data:
            application.interview_date = data['interview_date']
            update_fields.append('interview_date')

        application.save(update_fields=update_fields)
        return Response(JobApplicationSerializer(application).data)

    @action(detail=True, methods=['post'])
    def add_interview_note(self, request, pk=None):
        application = self.get_object()
        serializer = InterviewNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(application=application, interviewer=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class HiringDashboardView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        startup_id = request.query_params.get('startup')

        startup = None
        tenant = None

        if startup_id:
            from apps.startups.models import Startup
            try:
                startup = Startup.objects.get(id=startup_id)
            except Startup.DoesNotExist:
                pass

        if not startup and user.tenant:
            tenant = user.tenant

        data = HiringDashboardService.get_dashboard(
            startup=startup, tenant=tenant,
        )
        return Response(data)
