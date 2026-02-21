from django.utils.deprecation import MiddlewareMixin
from .models import AuditLog

METHOD_ACTION_MAP = {
    'POST': AuditLog.ActionType.CREATE,
    'PUT': AuditLog.ActionType.UPDATE,
    'PATCH': AuditLog.ActionType.UPDATE,
    'DELETE': AuditLog.ActionType.DELETE,
}


class AuditLogMiddleware(MiddlewareMixin):
    EXCLUDED_PATHS = frozenset(['/api/v1/health/', '/admin/jsi18n/'])

    def process_response(self, request, response):
        if request.path in self.EXCLUDED_PATHS:
            return response

        if not hasattr(request, 'user') or not request.user.is_authenticated:
            return response

        if request.method not in METHOD_ACTION_MAP:
            return response

        if response.status_code >= 400:
            return response

        try:
            action = METHOD_ACTION_MAP[request.method]
            path_parts = request.path.strip('/').split('/')
            resource_type = (
                path_parts[-2] if len(path_parts) >= 2 else path_parts[-1] if path_parts else 'unknown'
            )
            resource_id = path_parts[-1] if len(path_parts) >= 2 else ''

            x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
            ip = (
                x_forwarded_for.split(',')[0]
                if x_forwarded_for
                else request.META.get('REMOTE_ADDR')
            )

            AuditLog.objects.create(
                user=request.user,
                tenant=getattr(request, 'tenant', None),
                action=action,
                resource_type=resource_type,
                resource_id=resource_id,
                description=f'{request.method} {request.path}',
                ip_address=ip,
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
            )
        except Exception:
            pass

        return response
