/**
 * Auth boundary for the frontend. Every component talks to `authClient`, never to
 * axios/JWT endpoints directly. Swapping to Azure AD later means replacing the
 * internals of this file (e.g. with an MSAL redirect/popup flow) -- login pages,
 * route guards, and the rest of the app keep calling the same three functions.
 */
import axios from "axios";
import { apiClient } from "@/api/client";
import { useAuthStore, type AuthUser } from "@/store/authStore";

export const authClient = {
  async login(username: string, password: string): Promise<AuthUser> {
    const { data } = await axios.post("/api/auth/login/", { username, password });
    useAuthStore.getState().setSession(data.user, data.access, data.refresh);
    return data.user as AuthUser;
  },

  logout() {
    useAuthStore.getState().clear();
  },

  async fetchMe(): Promise<AuthUser> {
    const { data } = await apiClient.get("/api/auth/me/");
    return data as AuthUser;
  },
};
