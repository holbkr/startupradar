from django.contrib import admin
from .models import FeatureUpdate, Feedback, FeedbackVote, FeedbackComment


@admin.register(FeatureUpdate)
class FeatureUpdateAdmin(admin.ModelAdmin):
    list_display = [
        'title', 'version', 'update_type',
        'is_published', 'published_at',
    ]
    list_filter = ['update_type', 'is_published']
    search_fields = ['title', 'description']


class FeedbackCommentInline(admin.StackedInline):
    model = FeedbackComment
    extra = 0
    readonly_fields = ['user', 'created_at']


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = [
        'title', 'user', 'category', 'priority',
        'status', 'votes_count', 'created_at',
    ]
    list_filter = ['category', 'priority', 'status']
    search_fields = ['title', 'description']
    inlines = [FeedbackCommentInline]


@admin.register(FeedbackVote)
class FeedbackVoteAdmin(admin.ModelAdmin):
    list_display = ['feedback', 'user', 'created_at']


@admin.register(FeedbackComment)
class FeedbackCommentAdmin(admin.ModelAdmin):
    list_display = ['feedback', 'user', 'is_admin_reply', 'created_at']
    list_filter = ['is_admin_reply']
