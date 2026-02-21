from rest_framework.throttling import UserRateThrottle, AnonRateThrottle


class StandardUserThrottle(UserRateThrottle):
    rate = '1000/hour'


class StandardAnonThrottle(AnonRateThrottle):
    rate = '100/hour'


class AuthRateThrottle(AnonRateThrottle):
    """Tighter limit for auth endpoints to slow brute-force attacks."""
    rate = '20/minute'
