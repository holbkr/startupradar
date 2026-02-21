from datetime import timedelta

from django.db.models import Count, Sum, Avg, Q
from django.utils import timezone

from apps.startups.models import Startup
from apps.companies.models import Company
from apps.programs.models import Program, Application
from apps.investments.models import Fund, Investment, InvestmentOpportunity


class DashboardService:
    @staticmethod
    def get_ecosystem_overview(tenant=None):
        startup_f = {'tenant': tenant} if tenant else {}
        company_f = {**startup_f}

        return {
            'total_startups': Startup.objects.filter(**startup_f).count(),
            'verified_startups': Startup.objects.filter(**startup_f, is_verified=True).count(),
            'total_companies': Company.objects.filter(**company_f).count(),
            'verified_companies': Company.objects.filter(**company_f, is_verified=True).count(),
            'active_programs': Program.objects.filter(
                status__in=['OPEN', 'IN_PROGRESS'],
            ).count(),
            'total_funds': Fund.objects.filter(is_active=True).count(),
        }

    @staticmethod
    def get_startup_analytics(tenant=None):
        filters = {'tenant': tenant} if tenant else {}

        stage_distribution = list(
            Startup.objects.filter(**filters)
            .values('stage')
            .annotate(count=Count('id'))
            .order_by('stage')
        )

        industry_distribution = list(
            Startup.objects.filter(**filters)
            .values('industry')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        thirty_days_ago = timezone.now() - timedelta(days=30)
        new_startups = Startup.objects.filter(
            **filters, created_at__gte=thirty_days_ago,
        ).count()

        return {
            'stage_distribution': stage_distribution,
            'industry_distribution': industry_distribution,
            'new_startups_last_30_days': new_startups,
        }

    @staticmethod
    def get_investment_analytics(tenant=None):
        completed = Investment.objects.filter(status='COMPLETED')

        total_invested = completed.aggregate(total=Sum('amount'))['total'] or 0
        avg_investment = completed.aggregate(avg=Avg('amount'))['avg'] or 0

        by_round = list(
            completed.values('round_type')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('-total')
        )

        open_opportunities = InvestmentOpportunity.objects.filter(
            status='OPEN',
        ).count()

        return {
            'total_invested': total_invested,
            'average_investment': avg_investment,
            'investments_by_round': by_round,
            'open_opportunities': open_opportunities,
        }

    @staticmethod
    def get_program_analytics(tenant=None):
        applications_by_status = list(
            Application.objects.values('status')
            .annotate(count=Count('id'))
            .order_by('status')
        )

        agg = Application.objects.aggregate(
            total=Count('id'),
            accepted=Count('id', filter=Q(status='ACCEPTED')),
        )
        total = agg['total'] or 1
        accepted = agg['accepted'] or 0
        acceptance_rate = round((accepted / total) * 100, 2)

        return {
            'applications_by_status': applications_by_status,
            'acceptance_rate': acceptance_rate,
            'active_programs': Program.objects.filter(
                status__in=['OPEN', 'IN_PROGRESS'],
            ).count(),
        }
