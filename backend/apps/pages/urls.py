from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PublicLandingPageListView,
    PublicLandingPageDetailView,
    LandingPageViewSet,
    PageSectionViewSet,
    TeamMemberViewSet,
)

router = DefaultRouter()
router.register(r'manage', LandingPageViewSet, basename='landing-page')

urlpatterns = [
    # Public (no auth) — the main host catalogue
    path('', PublicLandingPageListView.as_view(), name='public-pages-list'),
    path('<slug:slug>/', PublicLandingPageDetailView.as_view(), name='public-page-detail'),

    # Authenticated management
    path('', include(router.urls)),

    # Nested section & team routes under a specific page
    path(
        'manage/<uuid:page_pk>/sections/',
        PageSectionViewSet.as_view({'get': 'list', 'post': 'create'}),
        name='page-sections-list',
    ),
    path(
        'manage/<uuid:page_pk>/sections/<uuid:pk>/',
        PageSectionViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
        name='page-sections-detail',
    ),
    path(
        'manage/<uuid:page_pk>/sections/reorder/',
        PageSectionViewSet.as_view({'post': 'reorder'}),
        name='page-sections-reorder',
    ),
    path(
        'manage/<uuid:page_pk>/team/',
        TeamMemberViewSet.as_view({'get': 'list', 'post': 'create'}),
        name='page-team-list',
    ),
    path(
        'manage/<uuid:page_pk>/team/<uuid:pk>/',
        TeamMemberViewSet.as_view({'get': 'retrieve', 'put': 'update', 'patch': 'partial_update', 'delete': 'destroy'}),
        name='page-team-detail',
    ),
]
