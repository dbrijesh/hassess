import pytest
from django.utils import timezone

from apps.assessments.models import AnswerOption, Question, Topic
from apps.exams.models import AssessmentTemplate, ExamQuestion, ExamSession
from apps.exams.services import (
    InsufficientQuestionsError,
    generate_session_questions,
    score_answer,
    start_session,
    submit_session,
)


@pytest.fixture
def question_bank(db):
    """12 topics x 3 difficulties x 10 questions, 5 options (3 correct) each."""
    topics = [Topic.objects.create(name=f"Topic {i}") for i in range(12)]
    for topic in topics:
        for difficulty in ["EASY", "MEDIUM", "COMPLEX"]:
            for i in range(10):
                q = Question.objects.create(topic=topic, text=f"{topic.name} {difficulty} Q{i}", difficulty=difficulty)
                correct = {0, 1, 2}
                for j in range(5):
                    AnswerOption.objects.create(question=q, text=f"opt{j}", is_correct=j in correct, order=j)
    return topics


@pytest.fixture
def template(db, question_bank):
    return AssessmentTemplate.objects.create(
        name="Default",
        total_questions=60,
        min_topics=8,
        duration_minutes=90,
        difficulty_mix={"COMPLEX": 30, "MEDIUM": 30, "EASY": 40},
        scoring_rules={"0": 0, "1": 0.3, "2": 0.6, "3": 1.0},
    )


@pytest.mark.django_db
def test_generate_session_questions_counts_and_spread(template):
    questions = generate_session_questions(template)
    assert len(questions) == 60

    difficulty_counts = {"EASY": 0, "MEDIUM": 0, "COMPLEX": 0}
    for q in questions:
        difficulty_counts[q.difficulty] += 1
    assert difficulty_counts == {"EASY": 24, "MEDIUM": 18, "COMPLEX": 18}

    distinct_topics = {q.topic_id for q in questions}
    assert len(distinct_topics) >= template.min_topics

    # no duplicate questions
    assert len({q.id for q in questions}) == 60


@pytest.mark.django_db
def test_generate_session_questions_insufficient_pool_raises(db):
    topic = Topic.objects.create(name="Only One Topic")
    for i in range(5):
        q = Question.objects.create(topic=topic, text=f"Q{i}", difficulty="EASY")
        for j in range(5):
            AnswerOption.objects.create(question=q, text=f"opt{j}", is_correct=j < 3, order=j)

    template = AssessmentTemplate.objects.create(
        name="Too Small",
        total_questions=60,
        min_topics=8,
        duration_minutes=90,
    )
    with pytest.raises(InsufficientQuestionsError):
        generate_session_questions(template)


@pytest.mark.django_db
def test_score_answer_all_tiers(question_bank):
    q = Question.objects.filter(difficulty="EASY").first()
    correct_ids = list(q.options.filter(is_correct=True).values_list("id", flat=True))
    wrong_id = q.options.filter(is_correct=False).first().id
    rules = {"0": 0, "1": 0.3, "2": 0.6, "3": 1.0}

    exam_question = ExamQuestion(question=q)  # not saved; score_answer only reads q.options

    assert score_answer(exam_question, set(), rules) == 0
    assert score_answer(exam_question, {correct_ids[0]}, rules) == 0.3
    assert score_answer(exam_question, {correct_ids[0], correct_ids[1]}, rules) == 0.6
    assert score_answer(exam_question, set(correct_ids), rules) == 1.0

    # No penalty: selecting a wrong option alongside all 3 correct still yields full credit.
    assert score_answer(exam_question, set(correct_ids) | {wrong_id}, rules) == 1.0


@pytest.mark.django_db
def test_start_and_submit_session_lifecycle(template, django_user_model):
    user = django_user_model.objects.create_user(username="taker", password="x")
    session = start_session(user, template)
    assert session.status == ExamSession.Status.IN_PROGRESS
    assert session.exam_questions.count() == 60
    assert session.max_score == 60 * 1.0

    submitted = submit_session(session)
    assert submitted.status == ExamSession.Status.SUBMITTED
    assert submitted.total_score == 0  # no answers submitted
    assert submitted.percentage == 0
