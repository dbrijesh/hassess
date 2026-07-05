import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import type { BulkUploadResponse, Question, Topic } from "@/api/types";

export function useTopics() {
  return useQuery({
    queryKey: ["topics"],
    queryFn: async () => (await apiClient.get<{ results?: Topic[] } | Topic[]>("/topics/")).data,
    select: (data) => (Array.isArray(data) ? data : data.results ?? []),
  });
}

export function useSaveTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (topic: Partial<Topic> & { id?: number }) => {
      if (topic.id) {
        return (await apiClient.patch(`/topics/${topic.id}/`, topic)).data;
      }
      return (await apiClient.post("/topics/", topic)).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["topics"] }),
  });
}

export interface QuestionFilters {
  topic?: number;
  difficulty?: string;
  search?: string;
  page?: number;
}

export function useQuestions(filters: QuestionFilters) {
  return useQuery({
    queryKey: ["questions", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.topic) params.set("topic", String(filters.topic));
      if (filters.difficulty) params.set("difficulty", filters.difficulty);
      if (filters.search) params.set("search", filters.search);
      if (filters.page) params.set("page", String(filters.page));
      return (await apiClient.get(`/questions/?${params.toString()}`)).data as {
        count: number;
        results: Question[];
      };
    },
  });
}

export function useSaveQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (question: Partial<Question> & { id?: number }) => {
      if (question.id) {
        return (await apiClient.put(`/questions/${question.id}/`, question)).data;
      }
      return (await apiClient.post("/questions/", question)).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["questions"] }),
  });
}

export function useDeleteQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await apiClient.delete(`/questions/${id}/`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["questions"] }),
  });
}

export async function bulkUploadQuestions(file: File, dryRun: boolean) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await apiClient.post<BulkUploadResponse>(
    `/questions/bulk-upload/?dry_run=${dryRun}`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data;
}

export async function downloadBulkUploadTemplate() {
  const response = await apiClient.get("/questions/bulk-upload/template/", {
    responseType: "blob",
  });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "question_upload_template.xlsx";
  link.click();
  URL.revokeObjectURL(url);
}
