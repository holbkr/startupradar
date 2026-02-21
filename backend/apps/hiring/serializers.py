from rest_framework import serializers
from .models import JobPosting, JobApplication, InterviewNote


class InterviewNoteSerializer(serializers.ModelSerializer):
    interviewer_name = serializers.CharField(
        source='interviewer.full_name', read_only=True, default=None,
    )

    class Meta:
        model = InterviewNote
        fields = [
            'id', 'round_name', 'notes', 'rating',
            'recommendation', 'interviewer', 'interviewer_name', 'created_at',
        ]
        read_only_fields = ['id', 'interviewer', 'created_at']


class JobApplicationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source='job.title', read_only=True)
    startup_name = serializers.CharField(source='job.startup.name', read_only=True)
    interview_notes = InterviewNoteSerializer(many=True, read_only=True)

    class Meta:
        model = JobApplication
        fields = [
            'id', 'job', 'job_title', 'startup_name',
            'applicant_name', 'applicant_email', 'applicant_phone',
            'applicant_user', 'resume', 'cover_letter',
            'portfolio_url', 'linkedin_url', 'experience_years', 'skills',
            'status', 'rating', 'reviewed_by', 'review_notes',
            'interview_date', 'interview_notes',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'status', 'rating', 'reviewed_by',
            'review_notes', 'created_at', 'updated_at',
        ]


class JobApplicationPublicSerializer(serializers.ModelSerializer):
    """For candidates submitting applications (no auth required)."""

    class Meta:
        model = JobApplication
        fields = [
            'applicant_name', 'applicant_email', 'applicant_phone',
            'resume', 'cover_letter', 'portfolio_url', 'linkedin_url',
            'experience_years', 'skills',
        ]


class ApplicationStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[
        'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'HIRED', 'REJECTED',
    ])
    review_notes = serializers.CharField(required=False, allow_blank=True)
    rating = serializers.IntegerField(required=False, min_value=1, max_value=5)
    interview_date = serializers.DateTimeField(required=False)


class JobPostingSerializer(serializers.ModelSerializer):
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    applications_count = serializers.IntegerField(read_only=True)
    posted_by_name = serializers.CharField(
        source='posted_by.full_name', read_only=True, default=None,
    )

    class Meta:
        model = JobPosting
        fields = [
            'id', 'startup', 'startup_name', 'title', 'slug',
            'description', 'requirements', 'responsibilities',
            'job_type', 'experience_level', 'location', 'is_remote',
            'salary_min', 'salary_max', 'salary_currency',
            'skills_required', 'benefits', 'status', 'deadline',
            'posted_by', 'posted_by_name', 'views_count',
            'applications_count', 'tenant',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'posted_by', 'views_count',
            'applications_count', 'created_at', 'updated_at',
        ]


class JobPostingListSerializer(serializers.ModelSerializer):
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    startup_logo = serializers.ImageField(source='startup.logo', read_only=True)
    applications_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = JobPosting
        fields = [
            'id', 'startup_name', 'startup_logo', 'title', 'slug',
            'job_type', 'experience_level', 'location', 'is_remote',
            'salary_min', 'salary_max', 'salary_currency',
            'status', 'deadline', 'applications_count', 'created_at',
        ]


class PublicJobPostingSerializer(serializers.ModelSerializer):
    """Public listing — no sensitive data."""
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    startup_logo = serializers.ImageField(source='startup.logo', read_only=True)

    class Meta:
        model = JobPosting
        fields = [
            'id', 'startup_name', 'startup_logo', 'title', 'slug',
            'description', 'requirements', 'responsibilities',
            'job_type', 'experience_level', 'location', 'is_remote',
            'salary_min', 'salary_max', 'salary_currency',
            'skills_required', 'benefits', 'deadline', 'created_at',
        ]


class HiringDashboardSerializer(serializers.Serializer):
    total_jobs = serializers.IntegerField()
    open_jobs = serializers.IntegerField()
    total_applications = serializers.IntegerField()
    pipeline = serializers.DictField()
    applications_trend = serializers.ListField()
    top_jobs = serializers.ListField()
