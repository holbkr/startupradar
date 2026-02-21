import { create } from "zustand";
import type { User, AuthTokens, UserRole } from "@/types";
import api from "@/lib/api";

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  loading: boolean;
  hydrate: () => void;
  login: (email: string, password: string, otp_code?: string) => Promise<{ mfa_required?: boolean }>;
  register: (data: Record<string, string>) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  tokens: null,
  loading: true,

  hydrate: () => {
    if (typeof window === "undefined") return set({ loading: false });
    const user = localStorage.getItem("user");
    const tokens = localStorage.getItem("tokens");
    set({
      user: user ? JSON.parse(user) : null,
      tokens: tokens ? JSON.parse(tokens) : null,
      loading: false,
    });
  },

  login: async (email, password, otp_code) => {
    const { data } = await api.post("/auth/login/", { email, password, otp_code });
    if (data.mfa_required) return { mfa_required: true };
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("tokens", JSON.stringify(data.tokens));
    set({ user: data.user, tokens: data.tokens });
    return {};
  },

  register: async (formData) => {
    const { data } = await api.post("/auth/register/", formData);
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("tokens", JSON.stringify(data.tokens));
    set({ user: data.user, tokens: data.tokens });
  },

  logout: () => {
    localStorage.removeItem("user");
    localStorage.removeItem("tokens");
    set({ user: null, tokens: null });
  },

  updateProfile: async (formData) => {
    const { data } = await api.patch("/auth/profile/", formData);
    localStorage.setItem("user", JSON.stringify(data));
    set({ user: data });
  },

  refreshUser: async () => {
    const { data } = await api.get<User>("/auth/profile/");
    localStorage.setItem("user", JSON.stringify(data));
    set({ user: data });
  },

  hasRole: (...roles) => {
    const user = get().user;
    return !!user && roles.includes(user.role);
  },
}));
