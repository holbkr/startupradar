from rest_framework.permissions import BasePermission


class IsPlatformAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'PLATFORM_ADMIN'
        )


class IsTenantAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ('PLATFORM_ADMIN', 'TENANT_ADMIN')
        )


class IsTenantMember(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.tenant is not None

    def has_object_permission(self, request, view, obj):
        if request.user.role == 'PLATFORM_ADMIN':
            return True
        if hasattr(obj, 'tenant'):
            return obj.tenant == request.user.tenant
        return True


class IsStartupOwner(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ('PLATFORM_ADMIN', 'STARTUP_OWNER')
        )


class IsInvestor(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ('PLATFORM_ADMIN', 'INVESTOR')
        )


class IsReviewer(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role in ('PLATFORM_ADMIN', 'REVIEWER')
        )


class ReadOnly(BasePermission):
    def has_permission(self, request, view):
        return request.method in ('GET', 'HEAD', 'OPTIONS')
