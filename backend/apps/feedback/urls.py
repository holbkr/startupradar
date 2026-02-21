from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PublicFeatureUpdateListView,
    FeatureUpdateViewSet,
    FeedbackViewSet,
)

router = DefaultRouter()
router.register(r'updates', FeatureUpdateViewSet, basename='feature-update')
router.register(r'feedback', FeedbackViewSet, basename='feedback')

urlpatterns = [
    # Public changelog
    path('changelog/', PublicFeatureUpdateListView.as_view(), name='public-changelog'),

    path('', include(router.urls)),
]
