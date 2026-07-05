"""
Exam session lifecycle: question selection, scoring, and submit/expiry.
"""

from __future__ import annotations

import random
from collections import defaultdict
from datetime import timedelta

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.assessments.models import Question, Topic
from apps.exams.models import AssessmentTemplate, ExamAnswer, ExamQuestion, ExamSession


class InsufficientQuestionsError(Exception):
    """Raised when the question bank can't satisfy a template's constraints."""


class SessionNotActiveError(Exception):
    """Raised when acting on a session that isn't IN_PROGRESS."""


def _largest_remainder_allocation(total: int, mix_pct: dict[str, float]) -> dict[str, int]:
    """Turn e.g. {'EASY':40,'MEDIUM':30,'COMPLEX':30} + total=60 into exact integer counts
    summing to `total`, using largest-remainder rounding so no question is lost/gained."""
    raw = {k: (pct / 100) * total for k, pct in mix_pct.items()}
    floors = {k: int(v) for k, v in raw.items()}
    remainder = total - sum(floors.values())
    remainders_sorted = sorted(raw.keys(), key=lambda k: raw[k] - floors[k], reverse=True)
    for k in remainders_sorted[:remainder]:
        floors[k] += 1
    return floors


def generate_session_questions(template: AssessmentTemplate) -> list[Question]:
    topics = list(template.topics.all()) if template.topics.exists() else list(
        Topic.objects.filter(is_active=True)
    )
    if len(topics) < template.min_topics:
        raise InsufficientQuestionsError(
            f"Template's topic pool has {len(topics)} topic(s), needs at least "
            f"{template.min_topics}."
        )

    targets = _largest_remainder_allocation(template.total_questions, template.difficulty_mix)

    pool: dict[int, dict[str, list[Question]]] = defaultdict(lambda: defaultdict(list))
    questions = Question.objects.filter(
        topic__in=topics, is_active=True
    ).select_related("topic").prefetch_related("options")
    for q in questions:
        pool[q.topic_id][q.difficulty].append(q)

    topic_ids = list(pool.keys())
    random.shuffle(topic_ids)
    for topic_id in topic_ids:
        for bucket in pool[topic_id].values():
            random.shuffle(bucket)

    if len(topic_ids) < template.min_topics:
        raise InsufficientQuestionsError(
            f"Only {len(topic_ids)} topic(s) in the pool have active questions, needs at "
            f"least {template.min_topics}."
        )

    selected: list[Question] = []
    topics_used: set[int] = set()

    for difficulty, target_count in targets.items():
        if target_count == 0:
            continue
        available = sum(len(pool[t][difficulty]) for t in topic_ids)
        if available < target_count:
            raise InsufficientQuestionsError(
                f"Not enough {difficulty} questions available: need {target_count}, "
                f"have {available}."
            )
        picked = 0
        cursor = 0
        while picked < target_count:
            t = topic_ids[cursor % len(topic_ids)]
            cursor += 1
            bucket = pool[t][difficulty]
            if bucket:
                selected.append(bucket.pop())
                topics_used.add(t)
                picked += 1

    if len(topics_used) < template.min_topics:
        raise InsufficientQuestionsError(
            f"The selected question set only spans {len(topics_used)} distinct topic(s), "
            f"needs at least {template.min_topics}. Add more questions to under-represented "
            f"topics so the mix can spread further."
        )

    random.shuffle(selected)
    return selected


@transaction.atomic
def start_session(user, template: AssessmentTemplate) -> ExamSession:
    questions = generate_session_questions(template)
    now = timezone.now()
    max_point_value = max(float(v) for v in template.scoring_rules.values())

    session = ExamSession.objects.create(
        user=user,
        template=template,
        status=ExamSession.Status.IN_PROGRESS,
        expires_at=now + timedelta(minutes=template.duration_minutes),
        settings_snapshot={
            "total_questions": template.total_questions,
            "min_topics": template.min_topics,
            "duration_minutes": template.duration_minutes,
            "difficulty_mix": template.difficulty_mix,
            "scoring_rules": template.scoring_rules,
        },
        max_score=len(questions) * max_point_value,
    )
    ExamQuestion.objects.bulk_create(
        [ExamQuestion(session=session, question=q, order=i) for i, q in enumerate(questions)]
    )
    return session


def _ensure_active(session: ExamSession) -> None:
    if session.status != ExamSession.Status.IN_PROGRESS:
        raise SessionNotActiveError(f"Session is {session.status}, not IN_PROGRESS.")
    if timezone.now() > session.expires_at:
        _finalize(session, ExamSession.Status.EXPIRED)
        raise SessionNotActiveError("Session has expired.")


def score_answer(exam_question: ExamQuestion, selected_option_ids: set[int], scoring_rules: dict) -> float:
    correct_ids = set(
        exam_question.question.options.filter(is_correct=True).values_list("id", flat=True)
    )
    correct_selected = len(correct_ids & set(selected_option_ids))
    return float(scoring_rules.get(str(correct_selected), 0))


@transaction.atomic
def submit_answer(
    session: ExamSession,
    exam_question: ExamQuestion,
    selected_option_ids: list[int],
    marked_for_review: bool | None = None,
) -> ExamAnswer:
    _ensure_active(session)
    points = score_answer(exam_question, selected_option_ids, session.settings_snapshot["scoring_rules"])
    defaults = {"points_earned": points}
    if marked_for_review is not None:
        defaults["marked_for_review"] = marked_for_review
    else:
        existing = ExamAnswer.objects.filter(exam_question=exam_question).first()
        defaults["marked_for_review"] = existing.marked_for_review if existing else False
    answer, _ = ExamAnswer.objects.update_or_create(exam_question=exam_question, defaults=defaults)
    answer.selected_options.set(selected_option_ids)
    return answer


def _finalize(session: ExamSession, status: str) -> ExamSession:
    total = session.exam_questions.aggregate(total=Sum("answer__points_earned"))["total"] or 0
    session.total_score = total
    session.percentage = round(100 * total / session.max_score, 2) if session.max_score else 0
    session.status = status
    session.submitted_at = timezone.now()
    session.save()
    return session


@transaction.atomic
def submit_session(session: ExamSession) -> ExamSession:
    if session.status != ExamSession.Status.IN_PROGRESS:
        return session
    if timezone.now() > session.expires_at:
        return _finalize(session, ExamSession.Status.EXPIRED)
    return _finalize(session, ExamSession.Status.SUBMITTED)
