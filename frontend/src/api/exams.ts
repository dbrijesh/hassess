import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import type {
  AssessmentTemplate,
  ExamSession,
  PlayerQuestion,
  ReviewQuestion,
} from "@/api/types";

export function useAvailableTemplates() {
  return useQuery({
    queryKey: ["templates", "available"],
    queryFn: async () => (await apiClient.get<AssessmentTemplate[]>("/exams/templates/available/")).data,
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: ["templates", "all"],
    queryFn: async () =>
      (await apiClient.get<{ results?: AssessmentTemplate[] } | AssessmentTemplate[]>(
        "/exams/templates/"
      )).data,
    select: (data) => (Array.isArray(data) ? data : data.results ?? []),
  });
}

export function useSaveTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (template: Partial<AssessmentTemplate> & { id?: number }) => {
      if (template.id) {
        return (await apiClient.patch(`/exams/templates/${template.id}/`, template)).data;
      }
      return (await apiClient.post("/exams/templates/", template)).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates"] }),
  });
}

export function useStartExam() {
  return useMutation({
    mutationFn: async (templateId: number) =>
      (await apiClient.post<ExamSession>("/exams/sessions/start/", { template_id: templateId })).data,
  });
}

export function useExamSession(sessionId: number | undefined) {
  return useQuery({
    enabled: !!sessionId,
    queryKey: ["exam-session", sessionId],
    queryFn: async () =>
      (
        await apiClient.get<{ session: ExamSession; questions: PlayerQuestion[] }>(
          `/exams/sessions/${sessionId}/`
        )
      ).data,
  });
}

export function useSubmitAnswer(sessionId: number) {
  return useMutation({
    mutationFn: async ({
      examQuestionId,
      selectedOptionIds,
      markedForReview,
    }: {
      examQuestionId: number;
      selectedOptionIds: number[];
      markedForReview?: boolean;
    }) =>
      (
        await apiClient.post(`/exams/sessions/${sessionId}/questions/${examQuestionId}/answer/`, {
          selected_option_ids: selectedOptionIds,
          ...(markedForReview !== undefined ? { marked_for_review: markedForReview } : {}),
        })
      ).data,
  });
}

export function useSubmitExam() {
  return useMutation({
    mutationFn: async (sessionId: number) =>
      (await apiClient.post<ExamSession>(`/exams/sessions/${sessionId}/submit/`)).data,
  });
}

export function useExamReview(sessionId: number | undefined) {
  return useQuery({
    enabled: !!sessionId,
    queryKey: ["exam-review", sessionId],
    queryFn: async () =>
      (
        await apiClient.get<{ session: ExamSession; questions: ReviewQuestion[] }>(
          `/exams/sessions/${sessionId}/review/`
        )
      ).data,
  });
}
