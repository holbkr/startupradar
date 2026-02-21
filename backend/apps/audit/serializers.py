from rest_framework import serializers
from .models import AuditLog, SecurityIncident


class AuditLogSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(
        source='user.email', read_only=True, default=None,
    )

    class Meta:
        model = AuditLog
        fields = [
            'id', 'user', 'user_email', 'tenant', 'action',
            'resource_type', 'resource_id', 'description',
            'ip_address', 'user_agent', 'old_data', 'new_data', 'timestamp',
        ]
        read_only_fields = fields


class SecurityIncidentSerializer(serializers.ModelSerializer):
    class Meta:
        model = SecurityIncident
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']
