from django.contrib import admin
from .models import KPI


@admin.register(KPI)
class KPIAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'category', 'target_value',
        'current_value', 'period_start',
    ]
    list_filter = ['category']
    search_fields = ['name']
