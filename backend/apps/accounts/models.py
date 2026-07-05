from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        ASSESSEE = "ASSESSEE", "Assessee"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ASSESSEE)

    # Marks which backend authenticated this user (local now, aad later) so the
    # AuthService can branch without needing a schema change to add providers.
    auth_provider = models.CharField(max_length=30, default="local")

    @property
    def is_admin(self) -> bool:
        return self.role == self.Role.ADMIN
