from django.contrib import admin
from .models import Program, Application, ApplicationDocument


@admin.register(Program)
class ProgramAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'program_type', 'status',
        'start_date', 'end_date', 'max_participants',
    ]
    list_filter = ['program_type', 'status']
    search_fields = ['name', 'description']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ['startup', 'program', 'status', 'applicant', 'submitted_at']
    list_filter = ['status', 'program']
    search_fields = ['startup__name']


@admin.register(ApplicationDocument)
class ApplicationDocumentAdmin(admin.ModelAdmin):
    list_display = ['application', 'title', 'uploaded_at']
