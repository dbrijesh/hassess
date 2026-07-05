import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore, type Role } from "@/store/authStore";

export function ProtectedRoute({ allow }: { allow?: Role[] }) {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  if (!accessToken || !user) {
    return <Navigate to="/login" replace />;
  }
  if (allow && !allow.includes(user.role)) {
    return <Navigate to={user.role === "ADMIN" ? "/admin/dashboard" : "/exam/start"} replace />;
  }
  return <Outlet />;
}
