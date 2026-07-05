"""
Excel bulk upload for the question bank.

Expected columns (case-insensitive, order doesn't matter):
    Topic, Difficulty, Question, Option1, Option2, ..., Option6, CorrectOptions

CorrectOptions is a comma-separated list of 1-based option numbers that are correct,
e.g. "1,3,5". Exactly 3 must be listed, each pointing at a non-empty option cell.
Difficulty must be one of Easy / Medium / Complex (case-insensitive).

Unknown topics are auto-created. This module never touches the DB on a dry run --
`validate_workbook` only reads and reports; `commit_rows` is the only function that writes.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import pandas as pd
from django.db import transaction

from apps.assessments.models import AnswerOption, Question, Topic

MAX_OPTIONS = 6
DIFFICULTY_MAP = {"easy": "EASY", "medium": "MEDIUM", "complex": "COMPLEX"}


@dataclass
class RowResult:
    row_number: int
    errors: list[str] = field(default_factory=list)
    cleaned: dict | None = None

    @property
    def is_valid(self) -> bool:
        return not self.errors


def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [str(c).strip() for c in df.columns]
    return df


def validate_workbook(file_obj) -> list[RowResult]:
    df = pd.read_excel(file_obj, dtype=str, engine="openpyxl")
    df = _normalize_columns(df)
    df = df.fillna("")

    required = {"Topic", "Difficulty", "Question", "CorrectOptions"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing required column(s): {', '.join(sorted(missing))}")

    option_columns = [f"Option{i}" for i in range(1, MAX_OPTIONS + 1) if f"Option{i}" in df.columns]
    if not option_columns:
        raise ValueError("No Option1..Option6 columns found.")

    results: list[RowResult] = []
    for idx, row in df.iterrows():
        row_number = idx + 2  # +1 for header, +1 for 0-index
        errors: list[str] = []

        topic_name = str(row["Topic"]).strip()
        difficulty_raw = str(row["Difficulty"]).strip().lower()
        question_text = str(row["Question"]).strip()
        correct_raw = str(row["CorrectOptions"]).strip()

        if not topic_name:
            errors.append("Topic is required.")
        if not question_text:
            errors.append("Question text is required.")
        difficulty = DIFFICULTY_MAP.get(difficulty_raw)
        if not difficulty:
            errors.append(f"Difficulty must be Easy/Medium/Complex, got '{row['Difficulty']}'.")

        options = []
        for col in option_columns:
            text = str(row[col]).strip()
            if text:
                options.append(text)
        if len(options) < 4:
            errors.append(f"Need at least 4 non-empty options, found {len(options)}.")

        correct_indexes: list[int] = []
        if correct_raw:
            for token in correct_raw.split(","):
                token = token.strip()
                if not token.isdigit():
                    errors.append(f"CorrectOptions token '{token}' is not a number.")
                    continue
                correct_indexes.append(int(token))
        else:
            errors.append("CorrectOptions is required.")

        if not errors:
            if len(correct_indexes) != 3:
                errors.append(
                    f"CorrectOptions must list exactly 3 option numbers, got {len(correct_indexes)}."
                )
            elif any(i < 1 or i > len(options) for i in correct_indexes):
                errors.append(f"CorrectOptions references an option number out of range 1..{len(options)}.")

        cleaned = None
        if not errors:
            correct_set = set(correct_indexes)
            cleaned = {
                "topic_name": topic_name,
                "difficulty": difficulty,
                "text": question_text,
                "options": [
                    {"text": opt, "is_correct": (i + 1) in correct_set, "order": i}
                    for i, opt in enumerate(options)
                ],
            }

        results.append(RowResult(row_number=row_number, errors=errors, cleaned=cleaned))

    return results


@transaction.atomic
def commit_rows(row_results: list[RowResult], created_by) -> dict:
    valid_rows = [r for r in row_results if r.is_valid]
    topic_cache: dict[str, Topic] = {}
    created_questions = 0
    created_topics = 0

    for row in valid_rows:
        topic_name = row.cleaned["topic_name"]
        topic = topic_cache.get(topic_name.lower())
        if topic is None:
            # get_or_create doesn't support __iexact lookups directly; resolve manually.
            topic = Topic.objects.filter(name__iexact=topic_name).first()
            if topic is None:
                topic = Topic.objects.create(name=topic_name)
                created_topics += 1
            topic_cache[topic_name.lower()] = topic

        question = Question.objects.create(
            topic=topic,
            text=row.cleaned["text"],
            difficulty=row.cleaned["difficulty"],
            created_by=created_by,
        )
        AnswerOption.objects.bulk_create(
            [AnswerOption(question=question, **opt) for opt in row.cleaned["options"]]
        )
        created_questions += 1

    return {
        "created_questions": created_questions,
        "created_topics": created_topics,
        "skipped_rows": len(row_results) - len(valid_rows),
    }
