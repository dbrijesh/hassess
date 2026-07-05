import { create } from "zustand";

export type Role = "ADMIN" | "ASSESSEE";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  clear: () => void;
}

const STORAGE_KEY = "hexa.auth";

function loadPersisted(): Pick<AuthState, "user" | "accessToken" | "refreshToken"> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, accessToken: null, refreshToken: null };
    return JSON.parse(raw);
  } catch {
    return { user: null, accessToken: null, refreshToken: null };
  }
}

function persist(state: Pick<AuthState, "user" | "accessToken" | "refreshToken">) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...loadPersisted(),
  setSession: (user, accessToken, refreshToken) => {
    const next = { user, accessToken, refreshToken };
    persist(next);
    set(next);
  },
  setAccessToken: (accessToken) => {
    const next = { user: get().user, accessToken, refreshToken: get().refreshToken };
    persist(next);
    set({ accessToken });
  },
  clear: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, accessToken: null, refreshToken: null });
  },
}));
