from django.urls import path

from apps.reporting.views import AttendeesView, DashboardView, LeaderboardView

urlpatterns = [
    path("leaderboard/", LeaderboardView.as_view(), name="leaderboard"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("attendees/", AttendeesView.as_view(), name="attendees"),
]
