from django.contrib import admin
from .models import AuditLog, SecurityIncident


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = [
        'user', 'action', 'resource_type', 'resource_id',
        'ip_address', 'timestamp',
    ]
    list_filter = ['action', 'resource_type', 'timestamp']
    search_fields = ['user__email', 'resource_type', 'description']

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SecurityIncident)
class SecurityIncidentAdmin(admin.ModelAdmin):
    list_display = ['title', 'severity', 'status', 'reported_by', 'created_at']
    list_filter = ['severity', 'status']
    search_fields = ['title', 'description']
