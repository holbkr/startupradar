import threading

from django.utils.deprecation import MiddlewareMixin
from apps.tenants.models import Tenant

_thread_local = threading.local()


def get_current_tenant():
    return getattr(_thread_local, 'tenant', None)


def set_current_tenant(tenant):
    _thread_local.tenant = tenant


class TenantMiddleware(MiddlewareMixin):
    """
    Resolves the current tenant from the authenticated user or from
    the X-Tenant-ID header and stores it on ``request.tenant`` plus
    thread-local storage for use in managers / services.
    """

    def process_request(self, request):
        tenant = None

        if hasattr(request, 'user') and request.user.is_authenticated:
            tenant = getattr(request.user, 'tenant', None)

        if tenant is None:
            tenant_id = request.META.get('HTTP_X_TENANT_ID')
            if tenant_id:
                try:
                    tenant = Tenant.objects.get(id=tenant_id, is_active=True)
                except (Tenant.DoesNotExist, ValueError):
                    pass

        request.tenant = tenant
        set_current_tenant(tenant)

    def process_response(self, request, response):
        set_current_tenant(None)
        return response
