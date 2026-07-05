from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin
from apps.exams.models import AssessmentTemplate, ExamQuestion, ExamSession
from apps.exams.serializers import (
    AssessmentTemplateSerializer,
    ExamQuestionPlayerSerializer,
    ExamQuestionReviewSerializer,
    ExamSessionSerializer,
    SubmitAnswerSerializer,
)
from apps.exams.services import (
    InsufficientQuestionsError,
    SessionNotActiveError,
    start_session,
    submit_answer,
    submit_session,
)


class AssessmentTemplateViewSet(viewsets.ModelViewSet):
    serializer_class = AssessmentTemplateSerializer
    permission_classes = [IsAdmin]
    queryset = AssessmentTemplate.objects.all().order_by("name")


class AvailableTemplatesView(APIView):
    """Templates an assessee can launch."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        templates = AssessmentTemplate.objects.filter(is_active=True).order_by("name")
        return Response(AssessmentTemplateSerializer(templates, many=True).data)


class StartExamView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        template_id = request.data.get("template_id")
        template = get_object_or_404(AssessmentTemplate, pk=template_id, is_active=True)
        try:
            session = start_session(request.user, template)
        except InsufficientQuestionsError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response(ExamSessionSerializer(session).data, status=status.HTTP_201_CREATED)


def _get_owned_session(request, session_id):
    return get_object_or_404(ExamSession, pk=session_id, user=request.user)


class ExamSessionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        session = _get_owned_session(request, session_id)
        questions = session.exam_questions.select_related("question__topic").prefetch_related(
            "question__options", "answer__selected_options"
        )
        return Response(
            {
                "session": ExamSessionSerializer(session).data,
                "questions": ExamQuestionPlayerSerializer(questions, many=True).data,
            }
        )


class SubmitAnswerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id, exam_question_id):
        session = _get_owned_session(request, session_id)
        exam_question = get_object_or_404(ExamQuestion, pk=exam_question_id, session=session)
        serializer = SubmitAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            answer = submit_answer(
                session,
                exam_question,
                serializer.validated_data["selected_option_ids"],
                serializer.validated_data.get("marked_for_review"),
            )
        except SessionNotActiveError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        return Response({"points_earned": answer.points_earned, "marked_for_review": answer.marked_for_review})


class SubmitExamView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        session = _get_owned_session(request, session_id)
        session = submit_session(session)
        return Response(ExamSessionSerializer(session).data)


class ExamReviewView(APIView):
    """Question-by-question breakdown, only available once a session is finalized."""

    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        session = get_object_or_404(ExamSession, pk=session_id)
        if session.user_id != request.user.id and not request.user.is_admin:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        if session.status == ExamSession.Status.IN_PROGRESS:
            return Response({"detail": "Session is still in progress."}, status=status.HTTP_409_CONFLICT)
        questions = session.exam_questions.select_related("question__topic").prefetch_related(
            "question__options", "answer__selected_options"
        )
        return Response(
            {
                "session": ExamSessionSerializer(session).data,
                "questions": ExamQuestionReviewSerializer(questions, many=True).data,
            }
        )
