import io
import base64

import pyotp
import qrcode
from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from apps.core.permissions import IsPlatformAdmin, IsTenantAdmin
from apps.core.throttling import AuthRateThrottle
from .models import User
from .serializers import (
    UserRegistrationSerializer,
    UserSerializer,
    UserProfileSerializer,
    ChangePasswordSerializer,
    MFAVerifySerializer,
    LoginSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'user': UserSerializer(user).data,
                'tokens': {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                },
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(generics.GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        password = serializer.validated_data['password']
        otp_code = serializer.validated_data.get('otp_code', '')

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'error': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.check_password(password):
            return Response(
                {'error': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {'error': 'Account is deactivated.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if user.is_mfa_enabled:
            if not otp_code:
                return Response(
                    {'mfa_required': True, 'message': 'MFA code required.'},
                    status=status.HTTP_200_OK,
                )
            totp = pyotp.TOTP(user.mfa_secret)
            if not totp.verify(otp_code):
                return Response(
                    {'error': 'Invalid MFA code.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )

        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        user.last_login_ip = (
            x_forwarded_for.split(',')[0]
            if x_forwarded_for
            else request.META.get('REMOTE_ADDR')
        )
        user.save(update_fields=['last_login_ip'])

        refresh = RefreshToken.for_user(user)
        refresh['role'] = user.role
        refresh['tenant_id'] = str(user.tenant_id) if user.tenant_id else None

        return Response({
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            },
        })


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(generics.GenericAPIView):
    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'message': 'Password updated successfully.'})


class MFASetupView(generics.GenericAPIView):
    """
    GET  — generate a new TOTP secret + QR code
    POST — verify OTP code to enable MFA
    DELETE — disable MFA
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        secret = pyotp.random_base32()
        user.mfa_secret = secret
        user.save(update_fields=['mfa_secret'])

        totp = pyotp.TOTP(secret)
        provisioning_uri = totp.provisioning_uri(
            name=user.email,
            issuer_name='IRIA Innovation Platform',
        )

        qr = qrcode.make(provisioning_uri)
        buffer = io.BytesIO()
        qr.save(buffer, format='PNG')
        qr_base64 = base64.b64encode(buffer.getvalue()).decode()

        return Response({
            'secret': secret,
            'qr_code': f'data:image/png;base64,{qr_base64}',
            'provisioning_uri': provisioning_uri,
        })

    def post(self, request):
        serializer = MFAVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user
        totp = pyotp.TOTP(user.mfa_secret)

        if totp.verify(serializer.validated_data['otp_code']):
            user.is_mfa_enabled = True
            user.save(update_fields=['is_mfa_enabled'])
            return Response({'message': 'MFA enabled successfully.'})

        return Response(
            {'error': 'Invalid OTP code.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    def delete(self, request):
        user = request.user
        user.is_mfa_enabled = False
        user.mfa_secret = ''
        user.save(update_fields=['is_mfa_enabled', 'mfa_secret'])
        return Response({'message': 'MFA disabled.'})


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'PLATFORM_ADMIN':
            return User.objects.all()
        if user.role == 'TENANT_ADMIN' and user.tenant:
            return User.objects.filter(tenant=user.tenant)
        return User.objects.filter(id=user.id)

    def get_permissions(self):
        if self.action in ('create', 'destroy'):
            return [IsPlatformAdmin()]
        if self.action in ('update', 'partial_update'):
            return [IsTenantAdmin()]
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'], permission_classes=[IsPlatformAdmin])
    def assign_tenant(self, request, pk=None):
        user = self.get_object()
        tenant_id = request.data.get('tenant_id')
        from apps.tenants.models import Tenant
        try:
            tenant = Tenant.objects.get(id=tenant_id)
        except Tenant.DoesNotExist:
            return Response(
                {'error': 'Tenant not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        user.tenant = tenant
        user.save(update_fields=['tenant'])
        return Response(UserSerializer(user).data)
