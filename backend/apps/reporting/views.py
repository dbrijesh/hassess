"""
Read-only aggregate reporting for admins: leaderboard, dashboard metrics, and the
all-attendees list. Built entirely on Django `annotate`/`values` aggregation so it
runs unchanged against SQLite or Azure SQL.

Per-topic/per-difficulty "accuracy" averages `ExamAnswer.points_earned` directly.
This assumes the common default scoring scale (full credit = 1.0 point per
question) -- true for the shipped default scoring_rules. If an admin configures a
template with a different max point value, accuracy comparisons across templates
with different scales should be read as relative, not literal percentages.
"""

from django.db.models import Avg, Count, F
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdmin
from apps.exams.models import ExamAnswer, ExamSession

FINALIZED = [ExamSession.Status.SUBMITTED, ExamSession.Status.EXPIRED]


def _template_filter(request):
    template_id = request.query_params.get("template")
    return {"template_id": template_id} if template_id else {}


class LeaderboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        sessions = (
            ExamSession.objects.filter(status__in=FINALIZED, **_template_filter(request))
            .select_related("user", "template")
            .order_by("-percentage", "started_at")
        )
        data = [
            {
                "session_id": s.id,
                "username": s.user.username,
                "template": s.template.name,
                "total_score": s.total_score,
                "max_score": s.max_score,
                "percentage": s.percentage,
                "status": s.status,
                "time_taken_seconds": (
                    int((s.submitted_at - s.started_at).total_seconds()) if s.submitted_at else None
                ),
                "submitted_at": s.submitted_at,
            }
            for s in sessions
        ]
        return Response(data)


class DashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        tf = _template_filter(request)
        all_sessions = ExamSession.objects.filter(**tf)
        finalized = all_sessions.filter(status__in=FINALIZED)

        total_attendees = all_sessions.values("user_id").distinct().count()
        total_sessions = all_sessions.count()
        finalized_count = finalized.count()
        completion_rate = round(100 * finalized_count / total_sessions, 2) if total_sessions else 0

        score_summary = finalized.aggregate(avg_percentage=Avg("percentage"), avg_score=Avg("total_score"))

        topic_accuracy = list(
            ExamAnswer.objects.filter(exam_question__session__status__in=FINALIZED, **{
                f"exam_question__session__{k}": v for k, v in tf.items()
            })
            .values(topic=F("exam_question__question__topic__name"))
            .annotate(avg_points=Avg("points_earned"), attempts=Count("id"))
            .order_by("-avg_points")
        )

        difficulty_accuracy = list(
            ExamAnswer.objects.filter(exam_question__session__status__in=FINALIZED, **{
                f"exam_question__session__{k}": v for k, v in tf.items()
            })
            .values(difficulty=F("exam_question__question__difficulty"))
            .annotate(avg_points=Avg("points_earned"), attempts=Count("id"))
            .order_by("difficulty")
        )

        score_distribution = list(finalized.values_list("percentage", flat=True))
        # Bucket into 0-10,10-20,...,90-100 in Python -- simplest portable approach.
        buckets = {f"{i}-{i + 10}": 0 for i in range(0, 100, 10)}
        for pct in score_distribution:
            idx = min(int(pct // 10), 9)
            key = f"{idx * 10}-{idx * 10 + 10}"
            buckets[key] += 1

        time_taken = []
        for s in finalized.exclude(submitted_at=None):
            time_taken.append(round((s.submitted_at - s.started_at).total_seconds() / 60, 1))

        return Response(
            {
                "total_attendees": total_attendees,
                "total_sessions": total_sessions,
                "finalized_sessions": finalized_count,
                "completion_rate": completion_rate,
                "avg_percentage": round(score_summary["avg_percentage"] or 0, 2),
                "avg_score": round(score_summary["avg_score"] or 0, 2),
                "topic_accuracy": topic_accuracy,
                "difficulty_accuracy": difficulty_accuracy,
                "score_distribution": buckets,
                "time_taken_minutes": time_taken,
            }
        )


class AttendeesView(APIView):
    """Flat list of every finalized attempt, for the admin 'all attendees' report table."""

    permission_classes = [IsAdmin]

    def get(self, request):
        sessions = (
            ExamSession.objects.filter(status__in=FINALIZED, **_template_filter(request))
            .select_related("user", "template")
            .order_by("-submitted_at")
        )
        data = [
            {
                "session_id": s.id,
                "username": s.user.username,
                "email": s.user.email,
                "template": s.template.name,
                "status": s.status,
                "total_score": s.total_score,
                "max_score": s.max_score,
                "percentage": s.percentage,
                "started_at": s.started_at,
                "submitted_at": s.submitted_at,
            }
            for s in sessions
        ]
        return Response(data)
