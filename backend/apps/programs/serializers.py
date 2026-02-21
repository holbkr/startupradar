from rest_framework import serializers
from .models import Program, Application, ApplicationDocument


class ApplicationDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicationDocument
        fields = ['id', 'title', 'file', 'uploaded_at']
        read_only_fields = ['id', 'uploaded_at']


class ApplicationSerializer(serializers.ModelSerializer):
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    applicant_name = serializers.CharField(
        source='applicant.full_name', read_only=True, default=None,
    )
    program_name = serializers.CharField(source='program.name', read_only=True)
    documents = ApplicationDocumentSerializer(many=True, read_only=True)

    class Meta:
        model = Application
        fields = [
            'id', 'program', 'program_name', 'startup', 'startup_name',
            'applicant', 'applicant_name', 'status', 'motivation',
            'additional_info', 'reviewed_by', 'review_notes', 'reviewed_at',
            'submitted_at', 'documents', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'applicant', 'status', 'reviewed_by', 'review_notes',
            'reviewed_at', 'submitted_at', 'created_at', 'updated_at',
        ]


class ApplicationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = ['program', 'startup', 'motivation', 'additional_info']


class ApplicationReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=['ACCEPTED', 'REJECTED', 'WAITLISTED'])
    review_notes = serializers.CharField(required=False, allow_blank=True)


class ProgramSerializer(serializers.ModelSerializer):
    accepted_count = serializers.IntegerField(read_only=True)
    total_applications = serializers.SerializerMethodField()

    class Meta:
        model = Program
        fields = [
            'id', 'name', 'slug', 'program_type', 'description',
            'eligibility_criteria', 'benefits', 'start_date', 'end_date',
            'application_deadline', 'max_participants', 'status',
            'cover_image', 'tenant', 'accepted_count', 'total_applications',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_total_applications(self, obj):
        return obj.applications.exclude(status='DRAFT').count()


class ProgramListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Program
        fields = [
            'id', 'name', 'slug', 'program_type', 'start_date',
            'end_date', 'application_deadline', 'status', 'max_participants',
        ]
