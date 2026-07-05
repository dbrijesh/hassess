export type Difficulty = "EASY" | "MEDIUM" | "COMPLEX";

export interface Topic {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  question_count: number;
  created_at: string;
}

export interface AnswerOption {
  id?: number;
  text: string;
  is_correct: boolean;
  order: number;
}

export interface Question {
  id: number;
  topic: number;
  topic_name: string;
  text: string;
  difficulty: Difficulty;
  is_active: boolean;
  options: AnswerOption[];
  created_at: string;
  updated_at: string;
}

export interface DifficultyMix {
  EASY?: number;
  MEDIUM?: number;
  COMPLEX?: number;
}

export interface ScoringRules {
  "0": number;
  "1": number;
  "2": number;
  "3": number;
}

export interface AssessmentTemplate {
  id: number;
  name: string;
  topics: number[];
  total_questions: number;
  min_topics: number;
  duration_minutes: number;
  difficulty_mix: DifficultyMix;
  scoring_rules: ScoringRules;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SessionStatus = "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";

export interface ExamSession {
  id: number;
  template: number;
  template_name: string;
  status: SessionStatus;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  total_score: number;
  max_score: number;
  percentage: number;
  remaining_seconds: number;
}

export interface PlayerOption {
  id: number;
  text: string;
}

export interface PlayerQuestion {
  id: number;
  order: number;
  text: string;
  topic_name: string;
  difficulty: Difficulty;
  options: PlayerOption[];
  selected_option_ids: number[];
  marked_for_review: boolean;
}

export interface ReviewOption {
  id: number;
  text: string;
  is_correct: boolean;
  was_selected: boolean;
}

export interface ReviewQuestion {
  id: number;
  order: number;
  text: string;
  topic_name: string;
  difficulty: Difficulty;
  points_earned: number;
  options: ReviewOption[];
}

export interface LeaderboardEntry {
  session_id: number;
  username: string;
  template: string;
  total_score: number;
  max_score: number;
  percentage: number;
  status: SessionStatus;
  time_taken_seconds: number | null;
  submitted_at: string | null;
}

export interface DashboardData {
  total_attendees: number;
  total_sessions: number;
  finalized_sessions: number;
  completion_rate: number;
  avg_percentage: number;
  avg_score: number;
  topic_accuracy: { topic: string; avg_points: number; attempts: number }[];
  difficulty_accuracy: { difficulty: Difficulty; avg_points: number; attempts: number }[];
  score_distribution: Record<string, number>;
  time_taken_minutes: number[];
}

export interface AttendeeRow {
  session_id: number;
  username: string;
  email: string;
  template: string;
  status: SessionStatus;
  total_score: number;
  max_score: number;
  percentage: number;
  started_at: string;
  submitted_at: string | null;
}

export interface BulkUploadRowResult {
  row: number;
  errors: string[];
  valid: boolean;
}

export interface BulkUploadResponse {
  dry_run: boolean;
  summary: { total_rows: number; valid_rows: number; invalid_rows: number };
  rows: BulkUploadRowResult[];
  result?: { created_questions: number; created_topics: number; skipped_rows: number };
}
