import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TenantAwareModel, TimeStampedModel


class JobPosting(TenantAwareModel):
    class JobType(models.TextChoices):
        FULL_TIME = 'FULL_TIME', 'Full-time'
        PART_TIME = 'PART_TIME', 'Part-time'
        CONTRACT = 'CONTRACT', 'Contract'
        INTERNSHIP = 'INTERNSHIP', 'Internship'
        REMOTE = 'REMOTE', 'Remote'
        FREELANCE = 'FREELANCE', 'Freelance'

    class ExperienceLevel(models.TextChoices):
        INTERN = 'INTERN', 'Intern'
        JUNIOR = 'JUNIOR', 'Junior'
        MID = 'MID', 'Mid-level'
        SENIOR = 'SENIOR', 'Senior'
        LEAD = 'LEAD', 'Lead'
        EXECUTIVE = 'EXECUTIVE', 'Executive'

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        OPEN = 'OPEN', 'Open'
        PAUSED = 'PAUSED', 'Paused'
        CLOSED = 'CLOSED', 'Closed'
        FILLED = 'FILLED', 'Filled'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    startup = models.ForeignKey(
        'startups.Startup',
        on_delete=models.CASCADE,
        related_name='job_postings',
    )
    title = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    requirements = models.TextField(blank=True)
    responsibilities = models.TextField(blank=True)
    job_type = models.CharField(max_length=15, choices=JobType.choices)
    experience_level = models.CharField(max_length=15, choices=ExperienceLevel.choices)
    location = models.CharField(max_length=200, blank=True)
    is_remote = models.BooleanField(default=False)
    salary_min = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
    )
    salary_max = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True,
    )
    salary_currency = models.CharField(max_length=3, default='AZN')
    skills_required = models.JSONField(default=list, blank=True)
    benefits = models.JSONField(default=list, blank=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.DRAFT,
    )
    deadline = models.DateField(null=True, blank=True)
    posted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='posted_jobs',
    )
    views_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} @ {self.startup.name}'

    @property
    def applications_count(self):
        return self.applications.count()


class JobApplication(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        REVIEWING = 'REVIEWING', 'Reviewing'
        SHORTLISTED = 'SHORTLISTED', 'Shortlisted'
        INTERVIEW = 'INTERVIEW', 'Interview'
        OFFERED = 'OFFERED', 'Offered'
        HIRED = 'HIRED', 'Hired'
        REJECTED = 'REJECTED', 'Rejected'
        WITHDRAWN = 'WITHDRAWN', 'Withdrawn'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job = models.ForeignKey(
        JobPosting, on_delete=models.CASCADE, related_name='applications',
    )
    applicant_name = models.CharField(max_length=255)
    applicant_email = models.EmailField()
    applicant_phone = models.CharField(max_length=20, blank=True)
    applicant_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='job_applications',
    )
    resume = models.FileField(upload_to='hiring/resumes/')
    cover_letter = models.TextField(blank=True)
    portfolio_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    experience_years = models.PositiveIntegerField(null=True, blank=True)
    skills = models.JSONField(default=list, blank=True)
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.PENDING,
    )
    rating = models.PositiveSmallIntegerField(
        null=True, blank=True,
        help_text='Reviewer rating 1-5',
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='reviewed_job_applications',
    )
    review_notes = models.TextField(blank=True)
    interview_date = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        unique_together = ['job', 'applicant_email']

    def __str__(self):
        return f'{self.applicant_name} → {self.job.title}'


class InterviewNote(TimeStampedModel):
    """Notes from each interview round."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(
        JobApplication, on_delete=models.CASCADE, related_name='interview_notes',
    )
    interviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
    )
    round_name = models.CharField(max_length=100, help_text='e.g. Phone Screen, Technical, Final')
    notes = models.TextField()
    rating = models.PositiveSmallIntegerField(
        null=True, blank=True, help_text='1-5',
    )
    recommendation = models.CharField(
        max_length=20, blank=True,
        choices=[
            ('STRONG_YES', 'Strong Yes'),
            ('YES', 'Yes'),
            ('NEUTRAL', 'Neutral'),
            ('NO', 'No'),
            ('STRONG_NO', 'Strong No'),
        ],
    )

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'{self.round_name} – {self.application.applicant_name}'
