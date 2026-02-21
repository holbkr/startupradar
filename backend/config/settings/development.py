from .base import *  # noqa: F401,F403

DEBUG = True

ALLOWED_HOSTS = ['*']

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}

CORS_ALLOW_ALL_ORIGINS = True

REST_FRAMEWORK['DEFAULT_THROTTLE_RATES'] = {
    'user': '10000/hour',
    'anon': '1000/hour',
}

SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'] = timedelta(hours=24)

EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
