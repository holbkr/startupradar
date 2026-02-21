from django.contrib import admin
from .models import Fund, InvestmentOpportunity, Investment


@admin.register(Fund)
class FundAdmin(admin.ModelAdmin):
    list_display = [
        'name', 'fund_type', 'total_capital',
        'available_capital', 'is_active',
    ]
    list_filter = ['fund_type', 'is_active']
    search_fields = ['name']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(InvestmentOpportunity)
class InvestmentOpportunityAdmin(admin.ModelAdmin):
    list_display = ['startup', 'title', 'amount_requested', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['title', 'startup__name']


@admin.register(Investment)
class InvestmentAdmin(admin.ModelAdmin):
    list_display = [
        'fund', 'startup', 'amount', 'equity_percentage',
        'status', 'investment_date',
    ]
    list_filter = ['status', 'round_type']
    search_fields = ['fund__name', 'startup__name']
