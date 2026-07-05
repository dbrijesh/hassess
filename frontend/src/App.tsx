import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { LoginPage } from "@/pages/auth/LoginPage";

import { DashboardPage } from "@/pages/admin/DashboardPage";
import { LeaderboardPage } from "@/pages/admin/LeaderboardPage";
import { AttendeesPage } from "@/pages/admin/AttendeesPage";
import { AttendeeDetailPage } from "@/pages/admin/AttendeeDetailPage";
import { QuestionsPage } from "@/pages/admin/QuestionsPage";
import { BulkUploadPage } from "@/pages/admin/BulkUploadPage";
import { TopicsPage } from "@/pages/admin/TopicsPage";
import { TemplatesPage } from "@/pages/admin/TemplatesPage";

import { ExamStartPage } from "@/pages/exam/ExamStartPage";
import { ExamPlayerPage } from "@/pages/exam/ExamPlayerPage";
import { ExamResultPage } from "@/pages/exam/ExamResultPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute allow={["ADMIN"]} />}>
          <Route element={<Layout />}>
            <Route path="/admin/dashboard" element={<DashboardPage />} />
            <Route path="/admin/leaderboard" element={<LeaderboardPage />} />
            <Route path="/admin/attendees" element={<AttendeesPage />} />
            <Route path="/admin/attendees/:sessionId" element={<AttendeeDetailPage />} />
            <Route path="/admin/questions" element={<QuestionsPage />} />
            <Route path="/admin/upload" element={<BulkUploadPage />} />
            <Route path="/admin/topics" element={<TopicsPage />} />
            <Route path="/admin/templates" element={<TemplatesPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allow={["ASSESSEE"]} />}>
          <Route element={<Layout />}>
            <Route path="/exam/start" element={<ExamStartPage />} />
          </Route>
          <Route path="/exam/:sessionId" element={<ExamPlayerPage />} />
          <Route path="/exam/:sessionId/result" element={<ExamResultPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
