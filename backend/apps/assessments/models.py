from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class Topic(models.Model):
    name = models.CharField(max_length=150, unique=True)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Question(models.Model):
    class Difficulty(models.TextChoices):
        EASY = "EASY", "Easy"
        MEDIUM = "MEDIUM", "Medium"
        COMPLEX = "COMPLEX", "Complex"

    topic = models.ForeignKey(Topic, on_delete=models.PROTECT, related_name="questions")
    text = models.TextField()
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["topic", "difficulty", "is_active"]),
        ]

    def __str__(self):
        return self.text[:60]

    def clean(self):
        if self.pk is None:
            return
        correct_count = self.options.filter(is_correct=True).count()
        total_count = self.options.count()
        if total_count and correct_count != 3:
            raise ValidationError("Each question must have exactly 3 correct options.")
        if total_count and total_count < 4:
            raise ValidationError("Each question needs at least 4 options (3 correct + 1+ distractor).")


class AnswerOption(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="options")
    text = models.CharField(max_length=500)
    is_correct = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.text[:60]
