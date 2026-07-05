from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.assessments.models import AnswerOption, Question, Topic

DEFAULT_DIFFICULTY_MIX = {"COMPLEX": 30, "MEDIUM": 30, "EASY": 40}
DEFAULT_SCORING_RULES = {"0": 0, "1": 0.3, "2": 0.6, "3": 1.0}


def default_difficulty_mix():
    return dict(DEFAULT_DIFFICULTY_MIX)


def default_scoring_rules():
    return dict(DEFAULT_SCORING_RULES)


class AssessmentTemplate(models.Model):
    name = models.CharField(max_length=150, unique=True)
    topics = models.ManyToManyField(
        Topic, blank=True, related_name="templates",
        help_text="Empty = draw from all active topics.",
    )
    total_questions = models.PositiveIntegerField(default=60)
    min_topics = models.PositiveIntegerField(default=8)
    duration_minutes = models.PositiveIntegerField(default=90)
    difficulty_mix = models.JSONField(default=default_difficulty_mix)
    scoring_rules = models.JSONField(default=default_scoring_rules)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def clean(self):
        pct_total = sum(self.difficulty_mix.values())
        if pct_total != 100:
            raise ValidationError(f"difficulty_mix percentages must sum to 100, got {pct_total}.")
        if set(self.difficulty_mix.keys()) - {"EASY", "MEDIUM", "COMPLEX"}:
            raise ValidationError("difficulty_mix keys must be EASY, MEDIUM, COMPLEX.")
        required_score_keys = {"0", "1", "2", "3"}
        if set(self.scoring_rules.keys()) != required_score_keys:
            raise ValidationError("scoring_rules must have exactly keys '0','1','2','3'.")

    def __str__(self):
        return self.name


class ExamSession(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = "IN_PROGRESS", "In progress"
        SUBMITTED = "SUBMITTED", "Submitted"
        EXPIRED = "EXPIRED", "Expired"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="exam_sessions"
    )
    template = models.ForeignKey(
        AssessmentTemplate, on_delete=models.PROTECT, related_name="sessions"
    )
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.IN_PROGRESS)
    started_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    submitted_at = models.DateTimeField(null=True, blank=True)

    # Frozen copy of the template's rules at session start, so later template edits
    # never change the scoring/timing of an in-flight or completed session.
    settings_snapshot = models.JSONField()

    total_score = models.FloatField(default=0)
    max_score = models.FloatField(default=0)
    percentage = models.FloatField(default=0)

    class Meta:
        ordering = ["-started_at"]
        indexes = [models.Index(fields=["user", "status"])]

    def __str__(self):
        return f"{self.user} - {self.template} ({self.status})"


class ExamQuestion(models.Model):
    session = models.ForeignKey(ExamSession, on_delete=models.CASCADE, related_name="exam_questions")
    question = models.ForeignKey(Question, on_delete=models.PROTECT)
    order = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ["order"]
        unique_together = [("session", "question")]


class ExamAnswer(models.Model):
    exam_question = models.OneToOneField(ExamQuestion, on_delete=models.CASCADE, related_name="answer")
    selected_options = models.ManyToManyField(AnswerOption, blank=True)
    points_earned = models.FloatField(default=0)
    marked_for_review = models.BooleanField(default=False)
    answered_at = models.DateTimeField(auto_now=True)
