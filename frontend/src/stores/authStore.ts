import { create } from "zustand";

type Role = "customer" | "operator" | "admin";

interface AuthState {
  isAuthenticated: boolean;
  role: Role;
  token: string | null;
  userName: string | null;
  login: (token: string, role: Role, userName: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  role: "customer",
  token: null,
  userName: null,
  login: (token, role, userName) =>
    set({ isAuthenticated: true, token, role, userName }),
  logout: () =>
    set({ isAuthenticated: false, token: null, role: "customer", userName: null }),
}));
