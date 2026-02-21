from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AuditLogViewSet, SecurityIncidentViewSet

router = DefaultRouter()
router.register(r'logs', AuditLogViewSet, basename='audit-log')
router.register(r'incidents', SecurityIncidentViewSet, basename='security-incident')

urlpatterns = [
    path('', include(router.urls)),
]
