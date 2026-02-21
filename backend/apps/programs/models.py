import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TenantAwareModel, TimeStampedModel


class Program(TenantAwareModel):
    class ProgramType(models.TextChoices):
        INCUBATION = 'INCUBATION', 'Incubation'
        ACCELERATION = 'ACCELERATION', 'Acceleration'
        MENTORSHIP = 'MENTORSHIP', 'Mentorship'
        GRANT = 'GRANT', 'Grant'

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        OPEN = 'OPEN', 'Open for Applications'
        CLOSED = 'CLOSED', 'Applications Closed'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    program_type = models.CharField(max_length=15, choices=ProgramType.choices)
    description = models.TextField()
    eligibility_criteria = models.TextField(blank=True)
    benefits = models.JSONField(default=list, blank=True)
    start_date = models.DateField()
    end_date = models.DateField()
    application_deadline = models.DateTimeField()
    max_participants = models.PositiveIntegerField(default=20)
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.DRAFT,
    )
    cover_image = models.ImageField(
        upload_to='programs/covers/', blank=True, null=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
    )

    class Meta:
        ordering = ['-start_date']

    def __str__(self):
        return f'{self.name} ({self.get_program_type_display()})'

    @property
    def accepted_count(self):
        return self.applications.filter(status='ACCEPTED').count()

    @property
    def is_full(self):
        return self.accepted_count >= self.max_participants


class Application(TimeStampedModel):
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        SUBMITTED = 'SUBMITTED', 'Submitted'
        UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
        ACCEPTED = 'ACCEPTED', 'Accepted'
        REJECTED = 'REJECTED', 'Rejected'
        WAITLISTED = 'WAITLISTED', 'Waitlisted'
        WITHDRAWN = 'WITHDRAWN', 'Withdrawn'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    program = models.ForeignKey(
        Program, on_delete=models.CASCADE, related_name='applications',
    )
    startup = models.ForeignKey(
        'startups.Startup',
        on_delete=models.CASCADE,
        related_name='applications',
    )
    applicant = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='applications',
    )
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.DRAFT,
    )
    motivation = models.TextField(blank=True)
    additional_info = models.JSONField(default=dict, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_applications',
    )
    review_notes = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ['program', 'startup']

    def __str__(self):
        return f'{self.startup.name} -> {self.program.name} ({self.status})'


class ApplicationDocument(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(
        Application, on_delete=models.CASCADE, related_name='documents',
    )
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='applications/documents/')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
