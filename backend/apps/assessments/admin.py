from django.contrib import admin

from apps.assessments.models import AnswerOption, Question, Topic


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 4


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "created_at")
    search_fields = ("name",)
    list_filter = ("is_active",)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("text", "topic", "difficulty", "is_active", "created_at")
    list_filter = ("topic", "difficulty", "is_active")
    search_fields = ("text",)
    inlines = [AnswerOptionInline]
