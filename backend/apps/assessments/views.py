from django.db.models import Count
from django.http import HttpResponse
from openpyxl import Workbook
from rest_framework import status, viewsets
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin
from apps.assessments.bulk_upload import MAX_OPTIONS, commit_rows, validate_workbook
from apps.assessments.filters import QuestionFilter
from apps.assessments.models import Question, Topic
from apps.assessments.serializers import QuestionSerializer, TopicSerializer


class TopicViewSet(viewsets.ModelViewSet):
    serializer_class = TopicSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        return Topic.objects.annotate(question_count=Count("questions")).order_by("name")


class QuestionViewSet(viewsets.ModelViewSet):
    serializer_class = QuestionSerializer
    permission_classes = [IsAdmin]
    filterset_class = QuestionFilter

    def get_queryset(self):
        return Question.objects.select_related("topic").prefetch_related("options")


class BulkUploadView(APIView):
    """
    POST an .xlsx file. `?dry_run=true` (default) validates and returns a row-by-row
    report without writing anything. `?dry_run=false` commits the previously-validated
    rows -- the client is expected to re-send the same file once it has shown the admin
    the dry-run report, so this endpoint always re-validates before committing.
    """

    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser]

    def post(self, request):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response({"detail": "No file uploaded."}, status=status.HTTP_400_BAD_REQUEST)

        dry_run = request.query_params.get("dry_run", "true").lower() != "false"

        try:
            row_results = validate_workbook(file_obj)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        report = [
            {"row": r.row_number, "errors": r.errors, "valid": r.is_valid} for r in row_results
        ]
        valid_count = sum(1 for r in row_results if r.is_valid)
        summary = {
            "total_rows": len(row_results),
            "valid_rows": valid_count,
            "invalid_rows": len(row_results) - valid_count,
        }

        if dry_run:
            return Response({"dry_run": True, "summary": summary, "rows": report})

        result = commit_rows(row_results, created_by=request.user)
        return Response({"dry_run": False, "summary": summary, "rows": report, "result": result})


class BulkUploadTemplateView(APIView):
    """Generates a blank .xlsx with the expected columns and one example row."""

    permission_classes = [IsAdmin]

    def get(self, request):
        wb = Workbook()
        ws = wb.active
        ws.title = "Questions"
        headers = ["Topic", "Difficulty", "Question"] + [
            f"Option{i}" for i in range(1, MAX_OPTIONS + 1)
        ] + ["CorrectOptions"]
        ws.append(headers)
        ws.append(
            [
                "Python Basics",
                "Easy",
                "Which of these are built-in Python data types?",
                "list",
                "dict",
                "tuple",
                "Frame",
                "",
                "",
                "1,2,3",
            ]
        )
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = "attachment; filename=question_upload_template.xlsx"
        wb.save(response)
        return response
