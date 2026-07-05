import random

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import User
from apps.assessments.models import AnswerOption, Question, Topic
from apps.exams.models import AssessmentTemplate

TOPICS = [
    "Python", "JavaScript", "SQL", "Django", "React", "Data Structures",
    "Algorithms", "System Design", "DevOps", "Cloud Fundamentals",
    "Networking", "Security Basics",
]
DIFFICULTIES = ["EASY", "MEDIUM", "COMPLEX"]
QUESTIONS_PER_BUCKET = 17  # 12 topics * 3 difficulties * 17 ~= 612 questions
OPTIONS_PER_QUESTION = 5


class Command(BaseCommand):
    help = "Seeds demo topics, questions, users, and a default assessment template."

    @transaction.atomic
    def handle(self, *args, **options):
        random.seed(42)

        admin, created = User.objects.get_or_create(
            username="admin",
            defaults={"email": "admin@example.com", "role": User.Role.ADMIN, "is_staff": True, "is_superuser": True},
        )
        if created:
            admin.set_password("Admin@12345")
            admin.save()
            self.stdout.write(self.style.SUCCESS("Created admin user (admin / Admin@12345)"))

        assessee, created = User.objects.get_or_create(
            username="assessee1",
            defaults={"email": "assessee1@example.com", "role": User.Role.ASSESSEE},
        )
        if created:
            assessee.set_password("Assessee@12345")
            assessee.save()
            self.stdout.write(self.style.SUCCESS("Created assessee user (assessee1 / Assessee@12345)"))

        total_questions = 0
        for topic_name in TOPICS:
            topic, _ = Topic.objects.get_or_create(name=topic_name)
            for difficulty in DIFFICULTIES:
                existing = Question.objects.filter(topic=topic, difficulty=difficulty).count()
                needed = QUESTIONS_PER_BUCKET - existing
                for i in range(existing, existing + max(needed, 0)):
                    question = Question.objects.create(
                        topic=topic,
                        text=(
                            f"[{topic_name} / {difficulty.title()}] Which of the following "
                            f"statements about {topic_name} (item {i + 1}) are correct?"
                        ),
                        difficulty=difficulty,
                        created_by=admin,
                    )
                    correct_positions = set(random.sample(range(OPTIONS_PER_QUESTION), 3))
                    options = [
                        AnswerOption(
                            question=question,
                            text=f"Statement {i + 1}.{j + 1} regarding {topic_name}",
                            is_correct=j in correct_positions,
                            order=j,
                        )
                        for j in range(OPTIONS_PER_QUESTION)
                    ]
                    AnswerOption.objects.bulk_create(options)
                    total_questions += 1

        self.stdout.write(self.style.SUCCESS(f"Ensured {total_questions} new question(s) across {len(TOPICS)} topics."))

        template, created = AssessmentTemplate.objects.get_or_create(
            name="Standard Assessment",
            defaults={
                "total_questions": 60,
                "min_topics": 8,
                "duration_minutes": 90,
                "difficulty_mix": {"COMPLEX": 30, "MEDIUM": 30, "EASY": 40},
                "scoring_rules": {"0": 0, "1": 0.3, "2": 0.6, "3": 1.0},
            },
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"Created default template '{template.name}'."))

        self.stdout.write(self.style.SUCCESS("Seed complete."))
