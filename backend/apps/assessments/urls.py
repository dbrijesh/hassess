from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.assessments.views import (
    BulkUploadTemplateView,
    BulkUploadView,
    QuestionViewSet,
    TopicViewSet,
)

router = DefaultRouter()
router.register("topics", TopicViewSet, basename="topic")
router.register("questions", QuestionViewSet, basename="question")

urlpatterns = [
    path("questions/bulk-upload/", BulkUploadView.as_view(), name="question-bulk-upload"),
    path(
        "questions/bulk-upload/template/",
        BulkUploadTemplateView.as_view(),
        name="question-bulk-upload-template",
    ),
    path("", include(router.urls)),
]
