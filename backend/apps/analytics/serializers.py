from rest_framework import serializers
from .models import KPI


class KPISerializer(serializers.ModelSerializer):
    achievement_rate = serializers.FloatField(read_only=True)

    class Meta:
        model = KPI
        fields = [
            'id', 'name', 'description', 'category', 'target_value',
            'current_value', 'unit', 'period_start', 'period_end',
            'achievement_rate', 'tenant', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class DashboardSerializer(serializers.Serializer):
    ecosystem = serializers.DictField()
    startups = serializers.DictField()
    investments = serializers.DictField()
    programs = serializers.DictField()
