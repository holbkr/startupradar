from rest_framework import serializers
from .models import Startup, StartupStageHistory, StartupMetric


class StartupMetricSerializer(serializers.ModelSerializer):
    class Meta:
        model = StartupMetric
        fields = ['id', 'metric_type', 'custom_name', 'value', 'date', 'created_at']
        read_only_fields = ['id', 'created_at']


class StartupStageHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(
        source='changed_by.full_name', read_only=True, default=None,
    )

    class Meta:
        model = StartupStageHistory
        fields = [
            'id', 'from_stage', 'to_stage', 'changed_by',
            'changed_by_name', 'notes', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class StartupSerializer(serializers.ModelSerializer):
    founder_name = serializers.CharField(
        source='founder.full_name', read_only=True, default=None,
    )
    stage_history = StartupStageHistorySerializer(many=True, read_only=True)
    recent_metrics = serializers.SerializerMethodField()

    class Meta:
        model = Startup
        fields = [
            'id', 'name', 'slug', 'description', 'stage', 'industry',
            'website', 'logo', 'founded_date', 'founder', 'founder_name',
            'team_size', 'pitch_deck', 'city', 'country', 'is_verified',
            'tags', 'tenant', 'stage_history', 'recent_metrics',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_recent_metrics(self, obj):
        metrics = obj.metrics.order_by('-date')[:10]
        return StartupMetricSerializer(metrics, many=True).data


class StartupListSerializer(serializers.ModelSerializer):
    founder_name = serializers.CharField(
        source='founder.full_name', read_only=True, default=None,
    )

    class Meta:
        model = Startup
        fields = [
            'id', 'name', 'slug', 'stage', 'industry', 'logo',
            'founder_name', 'team_size', 'city', 'is_verified', 'created_at',
        ]


class StartupCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Startup
        fields = [
            'name', 'slug', 'description', 'stage', 'industry',
            'website', 'logo', 'founded_date', 'team_size',
            'pitch_deck', 'city', 'country', 'tags',
        ]
