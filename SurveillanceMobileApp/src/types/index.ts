export type RootStackParamList = {
  Login: undefined;
  MainApp: undefined;
  Dashboard: undefined;
  CaseLog: undefined;
  Model: undefined;
  Settings: undefined;
};

export interface CaseData {
  id?: string;
  date: string;
  disease: string;
  region: string;
  severity: 'low' | 'medium' | 'high';
  symptoms: string[];
  notes?: string;
}

export interface AlertData {
  id: string;
  type: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: string;
}

export interface DashboardData {
  casesToday: number;
  totalCases: number;
  regions: number;
  activeAlerts: number;
  topDiseases: Array<{ name: string; count: number }>;
}

export interface PredictionResult {
  disease: string;
  confidence: number;
  severity: string;
  recommendation: string;
}
