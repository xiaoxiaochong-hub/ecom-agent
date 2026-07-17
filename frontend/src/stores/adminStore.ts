import { create } from "zustand";
import type { DashboardData } from "@/types/admin";

interface AdminState {
  dashboard: DashboardData | null;
  isLoading: boolean;
  setDashboard: (data: DashboardData) => void;
  setLoading: (v: boolean) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  dashboard: null,
  isLoading: false,
  setDashboard: (data) => set({ dashboard: data }),
  setLoading: (v) => set({ isLoading: v }),
}));
