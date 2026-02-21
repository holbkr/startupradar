from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    return Response({
        'status': 'healthy',
        'platform': 'IRIA Innovation & Ecosystem Management Platform',
    })


urlpatterns = [
    path('admin/', admin.site.urls),

    # Health
    path('api/v1/health/', health_check, name='health-check'),

    # OpenAPI schema & interactive docs
    path('api/v1/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/v1/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/v1/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # ── Core modules ──
    path('api/v1/auth/', include('apps.accounts.urls')),
    path('api/v1/tenants/', include('apps.tenants.urls')),
    path('api/v1/startups/', include('apps.startups.urls')),
    path('api/v1/companies/', include('apps.companies.urls')),
    path('api/v1/programs/', include('apps.programs.urls')),
    path('api/v1/investments/', include('apps.investments.urls')),
    path('api/v1/analytics/', include('apps.analytics.urls')),
    path('api/v1/audit/', include('apps.audit.urls')),

    # ── New modules ──
    path('api/v1/pages/', include('apps.pages.urls')),
    path('api/v1/hiring/', include('apps.hiring.urls')),
    path('api/v1/feedback/', include('apps.feedback.urls')),
    path('api/v1/ai/', include('apps.ai.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
