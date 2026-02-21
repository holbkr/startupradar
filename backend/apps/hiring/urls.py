from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PublicJobListView,
    PublicJobDetailView,
    PublicJobApplyView,
    JobPostingViewSet,
    JobApplicationViewSet,
    HiringDashboardView,
)

router = DefaultRouter()
router.register(r'jobs', JobPostingViewSet, basename='job-posting')
router.register(r'applications', JobApplicationViewSet, basename='job-application')

urlpatterns = [
    # Public (no auth)
    path('careers/', PublicJobListView.as_view(), name='public-jobs'),
    path('careers/<slug:slug>/', PublicJobDetailView.as_view(), name='public-job-detail'),
    path('careers/<slug:slug>/apply/', PublicJobApplyView.as_view(), name='public-job-apply'),

    # Dashboard
    path('dashboard/', HiringDashboardView.as_view(), name='hiring-dashboard'),

    # Authenticated management
    path('', include(router.urls)),
]
