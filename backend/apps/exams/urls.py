from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.exams.views import (
    AssessmentTemplateViewSet,
    AvailableTemplatesView,
    ExamReviewView,
    ExamSessionDetailView,
    StartExamView,
    SubmitAnswerView,
    SubmitExamView,
)

router = DefaultRouter()
router.register("templates", AssessmentTemplateViewSet, basename="assessment-template")

urlpatterns = [
    path("templates/available/", AvailableTemplatesView.as_view(), name="templates-available"),
    path("sessions/start/", StartExamView.as_view(), name="exam-start"),
    path("sessions/<int:session_id>/", ExamSessionDetailView.as_view(), name="exam-session-detail"),
    path(
        "sessions/<int:session_id>/questions/<int:exam_question_id>/answer/",
        SubmitAnswerView.as_view(),
        name="exam-submit-answer",
    ),
    path("sessions/<int:session_id>/submit/", SubmitExamView.as_view(), name="exam-submit"),
    path("sessions/<int:session_id>/review/", ExamReviewView.as_view(), name="exam-review"),
    path("", include(router.urls)),
]
