from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import KPIViewSet, DashboardView

router = DefaultRouter()
router.register(r'kpis', KPIViewSet, basename='kpi')

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('', include(router.urls)),
]
