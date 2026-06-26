import { create } from 'zustand';
import { apiClient } from './client';

interface DashboardStore {
  loading: boolean;
  error: string | null;
  data: any;
  fetchDashboard: () => Promise<void>;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  loading: false,
  error: null,
  data: null,
  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const data = await apiClient.getDashboardData();
      set({ data, loading: false });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to fetch dashboard',
        loading: false,
      });
    }
  },
}));

interface CasesStore {
  loading: boolean;
  error: string | null;
  cases: any[];
  fetchCases: () => Promise<void>;
  addCase: (caseData: any) => Promise<void>;
}

export const useCasesStore = create<CasesStore>((set) => ({
  loading: false,
  error: null,
  cases: [],
  fetchCases: async () => {
    set({ loading: true, error: null });
    try {
      const data = await apiClient.getCases();
      set({ cases: Array.isArray(data) ? data : [], loading: false });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to fetch cases',
        loading: false,
      });
    }
  },
  addCase: async (caseData) => {
    set({ loading: true, error: null });
    try {
      const newCase = await apiClient.logCase(caseData);
      set((state) => ({
        cases: [...state.cases, newCase],
        loading: false,
      }));
    } catch (error: any) {
      const message = error.message || 'Failed to add case';
      set({
        error: message,
        loading: false,
      });
      throw new Error(message);
    }
  },
}));

interface AlertsStore {
  loading: boolean;
  alerts: any[];
  fetchAlerts: () => Promise<void>;
}

export const useAlertsStore = create<AlertsStore>((set) => ({
  loading: false,
  alerts: [],
  fetchAlerts: async () => {
    set({ loading: true });
    try {
      const data = await apiClient.getAlerts();
      set({ alerts: Array.isArray(data) ? data : [], loading: false });
    } catch (error) {
      set({ loading: false });
    }
  },
}));
