import uuid
from django.db import models
from django.conf import settings
from apps.core.models import TimeStampedModel


class FeatureUpdate(TimeStampedModel):
    """Changelog / release notes pushed by platform admins."""

    class UpdateType(models.TextChoices):
        NEW_FEATURE = 'NEW_FEATURE', 'New Feature'
        IMPROVEMENT = 'IMPROVEMENT', 'Improvement'
        BUG_FIX = 'BUG_FIX', 'Bug Fix'
        SECURITY = 'SECURITY', 'Security Patch'
        MAINTENANCE = 'MAINTENANCE', 'Maintenance'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField()
    version = models.CharField(max_length=50, blank=True)
    update_type = models.CharField(max_length=15, choices=UpdateType.choices)
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='feature_updates',
    )
    image = models.ImageField(upload_to='updates/', blank=True, null=True)

    class Meta:
        ordering = ['-published_at', '-created_at']

    def __str__(self):
        return f'{self.version} – {self.title}'


class Feedback(TimeStampedModel):
    """User-submitted feedback, feature requests, and bug reports."""

    class Category(models.TextChoices):
        BUG = 'BUG', 'Bug Report'
        FEATURE_REQUEST = 'FEATURE_REQUEST', 'Feature Request'
        IMPROVEMENT = 'IMPROVEMENT', 'Improvement'
        UX = 'UX', 'UX / Usability'
        SECURITY = 'SECURITY', 'Security Concern'
        OTHER = 'OTHER', 'Other'

    class Priority(models.TextChoices):
        LOW = 'LOW', 'Low'
        MEDIUM = 'MEDIUM', 'Medium'
        HIGH = 'HIGH', 'High'
        CRITICAL = 'CRITICAL', 'Critical'

    class Status(models.TextChoices):
        OPEN = 'OPEN', 'Open'
        UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
        PLANNED = 'PLANNED', 'Planned'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'
        DECLINED = 'DECLINED', 'Declined'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='feedbacks',
    )
    title = models.CharField(max_length=255)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=Category.choices)
    priority = models.CharField(
        max_length=10, choices=Priority.choices, default=Priority.MEDIUM,
    )
    status = models.CharField(
        max_length=15, choices=Status.choices, default=Status.OPEN,
    )
    screenshot = models.ImageField(
        upload_to='feedback/screenshots/', blank=True, null=True,
    )
    admin_response = models.TextField(blank=True)
    responded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='feedback_responses',
    )
    votes_count = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(
        default=True, help_text='Visible to other users on the feedback board',
    )

    class Meta:
        ordering = ['-votes_count', '-created_at']

    def __str__(self):
        return f'[{self.category}] {self.title}'


class FeedbackVote(models.Model):
    """One upvote per user per feedback item."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    feedback = models.ForeignKey(
        Feedback, on_delete=models.CASCADE, related_name='votes',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feedback_votes',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['feedback', 'user']

    def __str__(self):
        return f'{self.user} voted on {self.feedback}'


class FeedbackComment(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    feedback = models.ForeignKey(
        Feedback, on_delete=models.CASCADE, related_name='comments',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
    )
    body = models.TextField()
    is_admin_reply = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f'Comment by {self.user} on {self.feedback}'
