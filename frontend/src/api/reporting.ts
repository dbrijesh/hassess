import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import type { AttendeeRow, DashboardData, LeaderboardEntry } from "@/api/types";

export function useLeaderboard(templateId?: number) {
  return useQuery({
    queryKey: ["leaderboard", templateId],
    queryFn: async () =>
      (
        await apiClient.get<LeaderboardEntry[]>("/reporting/leaderboard/", {
          params: templateId ? { template: templateId } : {},
        })
      ).data,
  });
}

export function useDashboard(templateId?: number) {
  return useQuery({
    queryKey: ["dashboard", templateId],
    queryFn: async () =>
      (
        await apiClient.get<DashboardData>("/reporting/dashboard/", {
          params: templateId ? { template: templateId } : {},
        })
      ).data,
  });
}

export function useAttendees(templateId?: number) {
  return useQuery({
    queryKey: ["attendees", templateId],
    queryFn: async () =>
      (
        await apiClient.get<AttendeeRow[]>("/reporting/attendees/", {
          params: templateId ? { template: templateId } : {},
        })
      ).data,
  });
}
