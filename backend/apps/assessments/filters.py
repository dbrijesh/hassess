import django_filters

from apps.assessments.models import Question


class QuestionFilter(django_filters.FilterSet):
    topic = django_filters.NumberFilter(field_name="topic_id")
    difficulty = django_filters.CharFilter(field_name="difficulty")
    search = django_filters.CharFilter(field_name="text", lookup_expr="icontains")

    class Meta:
        model = Question
        fields = ["topic", "difficulty", "is_active", "search"]
