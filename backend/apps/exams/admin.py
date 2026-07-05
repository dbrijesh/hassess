from django.contrib import admin

from apps.exams.models import AssessmentTemplate, ExamAnswer, ExamQuestion, ExamSession


@admin.register(AssessmentTemplate)
class AssessmentTemplateAdmin(admin.ModelAdmin):
    list_display = ("name", "total_questions", "min_topics", "duration_minutes", "is_active")
    filter_horizontal = ("topics",)


class ExamQuestionInline(admin.TabularInline):
    model = ExamQuestion
    extra = 0
    readonly_fields = ("question", "order")


@admin.register(ExamSession)
class ExamSessionAdmin(admin.ModelAdmin):
    list_display = ("user", "template", "status", "started_at", "total_score", "percentage")
    list_filter = ("status", "template")
    readonly_fields = ("settings_snapshot", "total_score", "max_score", "percentage")
    inlines = [ExamQuestionInline]


admin.site.register(ExamAnswer)
