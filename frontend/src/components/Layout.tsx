import { NavLink, Outlet, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { useAuthStore } from "@/store/authStore";
import { authClient } from "@/api/authClient";
import { ThemeToggle } from "@/components/ThemeToggle";

const adminNav = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/leaderboard", label: "Leaderboard" },
  { to: "/admin/attendees", label: "Attendees" },
  { to: "/admin/questions", label: "Questions" },
  { to: "/admin/upload", label: "Bulk Upload" },
  { to: "/admin/topics", label: "Topics" },
  { to: "/admin/templates", label: "Templates" },
];

const assesseeNav = [{ to: "/exam/start", label: "Start Assessment" }];

export function Layout() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const nav = user?.role === "ADMIN" ? adminNav : assesseeNav;

  function handleLogout() {
    authClient.logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-soft)] px-5 py-5">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[var(--color-accent)] shadow-[0_0_8px_var(--color-accent)]" />
            <span className="text-sm font-semibold tracking-[0.2em] text-[var(--color-text)]">
              HEXA ASSESS
            </span>
          </div>
          <ThemeToggle />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx(
                  "block rounded-lg px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-[var(--color-accent-soft)] text-[var(--color-accent-strong)]"
                    : "text-[var(--color-text-muted)] hover:bg-[var(--color-surface-raised)] hover:text-[var(--color-text)]"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-[var(--color-border-soft)] px-4 py-4">
          <div className="mb-2 truncate text-xs text-[var(--color-text-muted)]">
            {user?.username} &middot; {user?.role}
          </div>
          <button
            onClick={handleLogout}
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text-muted)] hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)]"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
