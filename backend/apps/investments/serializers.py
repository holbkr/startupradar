from django.db.models import Sum
from rest_framework import serializers
from .models import Fund, InvestmentOpportunity, Investment


class FundSerializer(serializers.ModelSerializer):
    invested_capital = serializers.DecimalField(
        max_digits=15, decimal_places=2, read_only=True,
    )
    manager_name = serializers.CharField(
        source='manager.full_name', read_only=True, default=None,
    )

    class Meta:
        model = Fund
        fields = [
            'id', 'name', 'slug', 'fund_type', 'description',
            'total_capital', 'available_capital', 'invested_capital',
            'focus_industries', 'focus_stages', 'min_investment',
            'max_investment', 'website', 'logo', 'manager', 'manager_name',
            'is_active', 'tenant', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class FundListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fund
        fields = [
            'id', 'name', 'slug', 'fund_type', 'total_capital',
            'available_capital', 'focus_industries', 'is_active', 'logo',
        ]


class InvestmentOpportunitySerializer(serializers.ModelSerializer):
    startup_name = serializers.CharField(source='startup.name', read_only=True)
    investments_count = serializers.SerializerMethodField()
    total_invested = serializers.SerializerMethodField()

    class Meta:
        model = InvestmentOpportunity
        fields = [
            'id', 'startup', 'startup_name', 'title', 'description',
            'amount_requested', 'equity_offered', 'valuation', 'round_type',
            'status', 'pitch_deck', 'closing_date', 'investments_count',
            'total_invested', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_investments_count(self, obj):
        return obj.investments.filter(status='COMPLETED').count()

    def get_total_invested(self, obj):
        total = obj.investments.filter(status='COMPLETED').aggregate(
            total=Sum('amount'),
        )['total']
        return total or 0


class InvestmentSerializer(serializers.ModelSerializer):
    fund_name = serializers.CharField(source='fund.name', read_only=True)
    startup_name = serializers.CharField(source='startup.name', read_only=True)

    class Meta:
        model = Investment
        fields = [
            'id', 'fund', 'fund_name', 'opportunity', 'startup',
            'startup_name', 'amount', 'equity_percentage', 'round_type',
            'status', 'investment_date', 'notes', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
