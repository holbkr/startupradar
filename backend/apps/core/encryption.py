from cryptography.fernet import Fernet
from django.conf import settings

_fernet_instance = None


def get_fernet():
    global _fernet_instance
    if _fernet_instance is None:
        key = settings.FIELD_ENCRYPTION_KEY
        if isinstance(key, str):
            key = key.encode()
        _fernet_instance = Fernet(key)
    return _fernet_instance


def encrypt_field(value: str) -> str:
    if not value:
        return value
    return get_fernet().encrypt(value.encode()).decode()


def decrypt_field(value: str) -> str:
    if not value:
        return value
    return get_fernet().decrypt(value.encode()).decode()
