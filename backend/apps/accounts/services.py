"""
Auth boundary.

Every call site (views, management commands, frontend token issuance) goes through
AuthService rather than talking to Django's auth backends or simplejwt directly. When
Azure AD SSO is added later, only this module (and its `AUTH_PROVIDER` branch) needs to
change -- the REST endpoints, permissions, and frontend authClient contract stay the same.
"""

from __future__ import annotations

from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User


class AuthService:
    @staticmethod
    def authenticate_local(username: str, password: str) -> User | None:
        user = authenticate(username=username, password=password)
        if user is not None and not user.is_active:
            return None
        return user

    @staticmethod
    def issue_tokens(user: User) -> dict:
        refresh = RefreshToken.for_user(user)
        refresh["role"] = user.role
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }
