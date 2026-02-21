from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone

from .models import JobPosting, JobApplication


class HiringDashboardService:
    @staticmethod
    def get_dashboard(startup=None, tenant=None):
        job_filters = {}
        if startup:
            job_filters['startup'] = startup
        elif tenant:
            job_filters['tenant'] = tenant

        jobs = JobPosting.objects.filter(**job_filters)
        total_jobs = jobs.count()
        open_jobs = jobs.filter(status='OPEN').count()

        app_filters = {}
        if startup:
            app_filters['job__startup'] = startup
        elif tenant:
            app_filters['job__tenant'] = tenant

        apps_qs = JobApplication.objects.filter(**app_filters)
        total_applications = apps_qs.count()

        pipeline = dict(
            apps_qs.values('status')
            .annotate(count=Count('id'))
            .values_list('status', 'count')
        )

        thirty_days_ago = timezone.now() - timedelta(days=30)
        trend = list(
            apps_qs.filter(created_at__gte=thirty_days_ago)
            .extra(select={'day': "DATE(created_at)"})
            .values('day')
            .annotate(count=Count('id'))
            .order_by('day')
        )

        top_jobs = list(
            jobs.filter(status='OPEN')
            .annotate(app_count=Count('applications'))
            .order_by('-app_count')
            .values('id', 'title', 'app_count')[:5]
        )

        return {
            'total_jobs': total_jobs,
            'open_jobs': open_jobs,
            'total_applications': total_applications,
            'pipeline': pipeline,
            'applications_trend': trend,
            'top_jobs': top_jobs,
        }
