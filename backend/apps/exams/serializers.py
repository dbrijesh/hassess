from rest_framework import serializers

from apps.exams.models import AssessmentTemplate, ExamAnswer, ExamQuestion, ExamSession


class AssessmentTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssessmentTemplate
        fields = [
            "id",
            "name",
            "topics",
            "total_questions",
            "min_topics",
            "duration_minutes",
            "difficulty_mix",
            "scoring_rules",
            "is_active",
            "created_at",
            "updated_at",
        ]

    def validate_difficulty_mix(self, value):
        if set(value.keys()) - {"EASY", "MEDIUM", "COMPLEX"} or not value:
            raise serializers.ValidationError("Keys must be a subset of EASY, MEDIUM, COMPLEX.")
        if sum(value.values()) != 100:
            raise serializers.ValidationError(f"Percentages must sum to 100, got {sum(value.values())}.")
        return value

    def validate_scoring_rules(self, value):
        if set(value.keys()) != {"0", "1", "2", "3"}:
            raise serializers.ValidationError("Keys must be exactly '0', '1', '2', '3'.")
        return value


class AnswerOptionPlayerSerializer(serializers.Serializer):
    """Option view shown to an assessee while an exam is in progress -- never reveals is_correct."""

    id = serializers.IntegerField()
    text = serializers.CharField()


class ExamQuestionPlayerSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    order = serializers.IntegerField()
    text = serializers.CharField(source="question.text")
    topic_name = serializers.CharField(source="question.topic.name")
    difficulty = serializers.CharField(source="question.difficulty")
    options = serializers.SerializerMethodField()
    selected_option_ids = serializers.SerializerMethodField()
    marked_for_review = serializers.SerializerMethodField()

    def get_options(self, obj):
        return AnswerOptionPlayerSerializer(obj.question.options.all(), many=True).data

    def get_selected_option_ids(self, obj):
        answer = getattr(obj, "answer", None)
        if answer is None:
            return []
        return list(answer.selected_options.values_list("id", flat=True))

    def get_marked_for_review(self, obj):
        answer = getattr(obj, "answer", None)
        return answer.marked_for_review if answer else False


class ExamSessionSerializer(serializers.ModelSerializer):
    template_name = serializers.CharField(source="template.name", read_only=True)
    remaining_seconds = serializers.SerializerMethodField()

    class Meta:
        model = ExamSession
        fields = [
            "id",
            "template",
            "template_name",
            "status",
            "started_at",
            "expires_at",
            "submitted_at",
            "total_score",
            "max_score",
            "percentage",
            "remaining_seconds",
        ]
        read_only_fields = fields

    def get_remaining_seconds(self, obj):
        from django.utils import timezone

        if obj.status != ExamSession.Status.IN_PROGRESS:
            return 0
        delta = (obj.expires_at - timezone.now()).total_seconds()
        return max(0, int(delta))


class AnswerOptionReviewSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    text = serializers.CharField()
    is_correct = serializers.BooleanField()
    was_selected = serializers.SerializerMethodField()

    def get_was_selected(self, obj):
        selected_ids = self.context.get("selected_ids", set())
        return obj.id in selected_ids


class ExamQuestionReviewSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    order = serializers.IntegerField()
    text = serializers.CharField(source="question.text")
    topic_name = serializers.CharField(source="question.topic.name")
    difficulty = serializers.CharField(source="question.difficulty")
    points_earned = serializers.SerializerMethodField()
    options = serializers.SerializerMethodField()

    def get_points_earned(self, obj):
        answer = getattr(obj, "answer", None)
        return answer.points_earned if answer else 0

    def get_options(self, obj):
        answer = getattr(obj, "answer", None)
        selected_ids = set(answer.selected_options.values_list("id", flat=True)) if answer else set()
        return AnswerOptionReviewSerializer(
            obj.question.options.all(), many=True, context={"selected_ids": selected_ids}
        ).data


class SubmitAnswerSerializer(serializers.Serializer):
    selected_option_ids = serializers.ListField(child=serializers.IntegerField(), allow_empty=True)
    marked_for_review = serializers.BooleanField(required=False)
