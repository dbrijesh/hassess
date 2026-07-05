from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/", include("apps.assessments.urls")),
    path("api/exams/", include("apps.exams.urls")),
    path("api/reporting/", include("apps.reporting.urls")),
]
