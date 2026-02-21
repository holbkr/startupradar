from django.contrib import admin
from .models import JobPosting, JobApplication, InterviewNote


class InterviewNoteInline(admin.StackedInline):
    model = InterviewNote
    extra = 0
    readonly_fields = ['interviewer', 'created_at']


@admin.register(JobPosting)
class JobPostingAdmin(admin.ModelAdmin):
    list_display = [
        'title', 'startup', 'job_type', 'experience_level',
        'status', 'views_count', 'deadline', 'created_at',
    ]
    list_filter = ['status', 'job_type', 'experience_level', 'is_remote']
    search_fields = ['title', 'startup__name', 'description']
    prepopulated_fields = {'slug': ('title',)}


@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = [
        'applicant_name', 'job', 'status', 'rating',
        'experience_years', 'created_at',
    ]
    list_filter = ['status', 'rating']
    search_fields = ['applicant_name', 'applicant_email', 'job__title']
    inlines = [InterviewNoteInline]


@admin.register(InterviewNote)
class InterviewNoteAdmin(admin.ModelAdmin):
    list_display = ['application', 'round_name', 'rating', 'recommendation', 'created_at']
    list_filter = ['recommendation', 'rating']
