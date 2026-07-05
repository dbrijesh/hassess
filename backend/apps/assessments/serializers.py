from django.db import transaction
from rest_framework import serializers

from apps.assessments.models import AnswerOption, Question, Topic


class TopicSerializer(serializers.ModelSerializer):
    question_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Topic
        fields = ["id", "name", "description", "is_active", "question_count", "created_at"]


class AnswerOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnswerOption
        fields = ["id", "text", "is_correct", "order"]


class QuestionSerializer(serializers.ModelSerializer):
    options = AnswerOptionSerializer(many=True)
    topic_name = serializers.CharField(source="topic.name", read_only=True)

    class Meta:
        model = Question
        fields = [
            "id",
            "topic",
            "topic_name",
            "text",
            "difficulty",
            "is_active",
            "options",
            "created_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_by", "created_at", "updated_at"]

    def validate_options(self, options):
        if len(options) < 4:
            raise serializers.ValidationError(
                "A question needs at least 4 options (3 correct + 1+ distractor)."
            )
        correct_count = sum(1 for o in options if o.get("is_correct"))
        if correct_count != 3:
            raise serializers.ValidationError(
                f"A question must have exactly 3 correct options, got {correct_count}."
            )
        return options

    @transaction.atomic
    def create(self, validated_data):
        options_data = validated_data.pop("options")
        request = self.context.get("request")
        if request is not None:
            validated_data["created_by"] = request.user
        question = Question.objects.create(**validated_data)
        AnswerOption.objects.bulk_create(
            [AnswerOption(question=question, **opt) for opt in options_data]
        )
        return question

    @transaction.atomic
    def update(self, instance, validated_data):
        options_data = validated_data.pop("options", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if options_data is not None:
            instance.options.all().delete()
            AnswerOption.objects.bulk_create(
                [AnswerOption(question=instance, **opt) for opt in options_data]
            )
        return instance
