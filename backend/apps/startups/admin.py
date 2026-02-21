from django.contrib import admin
from .models import Startup, StartupStageHistory, StartupMetric


@admin.register(Startup)
class StartupAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'stage', 'industry', 'founder',
        'team_size', 'is_verified', 'created_at',
    ]
    list_filter = ['stage', 'industry', 'is_verified']
    search_fields = ['name', 'description']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(StartupStageHistory)
class StartupStageHistoryAdmin(admin.ModelAdmin):
    list_display = ['startup', 'from_stage', 'to_stage', 'changed_by', 'created_at']
    list_filter = ['from_stage', 'to_stage']


@admin.register(StartupMetric)
class StartupMetricAdmin(admin.ModelAdmin):
    list_display = ['startup', 'metric_type', 'value', 'date']
    list_filter = ['metric_type']
