import axios, { AxiosInstance } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { offlinePredictor } from './offlinePredictor';
import { OfflineDatabase, SyncManager } from './offlineDb';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || process.env.REACT_APP_API_URL || 'http://10.0.2.2:3000/api';

const AUTH_FLAG_KEY = 'surveillance_auth_ok';

interface ApiClientConfig {
  baseURL: string;
  timeout?: number;
}

class ApiClient {
  private http: AxiosInstance;
  private isOnline = false;
  private syncManager: SyncManager;

  constructor(config: ApiClientConfig) {
    this.http = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.syncManager = new SyncManager(this.http);

    NetInfo.addEventListener((state) => {
      this.isOnline = (state.isConnected ?? false) && (state.isInternetReachable ?? false);

      if (this.isOnline) {
        this.autoSync();
      }
    });
  }

  async predictDisease(symptoms: string[], severity = 'Low') {
    try {
      const response = await this.http.post('/predict', { symptoms, severity });
      return response.data.data || response.data;
    } catch {
      // Fall through to the bundled offline model.
    }

    return {
      ...offlinePredictor.predictDisease(symptoms),
      offline: true,
      timestamp: new Date().toISOString(),
    };
  }

  async logCase(data: {
    predictedDisease?: string;
    disease?: string;
    severity: 'Low' | 'Medium' | 'High';
    userLocation: {
      latitude: number;
      longitude: number;
    };
    symptoms?: string[];
    notes?: string;
    selectedFacility?: unknown;
    reportStandard?: unknown;
  }) {
    const payload = {
      ...data,
      predictedDisease: data.predictedDisease || data.disease,
      source: 'mobile-app',
    };

    try {
      const response = await this.http.post('/log-case', payload);
      return response.data.data || response.data;
    } catch {
      return OfflineDatabase.queueCase(payload);
    }
  }

  async getDashboardData() {
    return this.getTrends(7);
  }

  async getCases() {
    const response = await this.get('/cases');
    return response.data?.data || response.data || [];
  }

  async getAlerts() {
    const trends = await this.getTrends(7);
    return trends.alerts || [];
  }

  async suggestSymptoms(query: string) {
    try {
      const response = await this.http.get(`/symptoms?q=${encodeURIComponent(query)}`);
      return response.data?.data || [];
    } catch {
      return offlinePredictor.suggestSymptoms(query);
    }
  }

  async getNearbyFacilities(location: { latitude: number; longitude: number }, limit = 5) {
    try {
      const response = await this.http.get(
        `/facilities/nearby?lat=${location.latitude}&lng=${location.longitude}&limit=${limit}`
      );
      return response.data?.data || [];
    } catch {
      return this.getOfflineFacilities(location, limit);
    }
  }

  async addPendingFacility(facility: {
    name: string;
    type: string;
    latitude: number;
    longitude: number;
    notes?: string;
  }) {
    return OfflineDatabase.addPendingFacility(facility);
  }

  async getPendingFacilities() {
    return OfflineDatabase.getPendingFacilities();
  }

  async getModelInfo() {
    const response = await this.get('/model/info');
    return response.data?.data || response.data;
  }

  async verifyPasscode(passcode: string) {
    const response = await this.http.post('/auth/verify-passcode', { passcode });
    const authenticated = Boolean(response.data?.authenticated);

    if (authenticated) {
      await AsyncStorage.setItem(AUTH_FLAG_KEY, 'true');
    }

    return authenticated;
  }

  async verifyAuth() {
    return (await AsyncStorage.getItem(AUTH_FLAG_KEY)) === 'true';
  }

  async logout() {
    await AsyncStorage.removeItem(AUTH_FLAG_KEY);
  }

  async getTrends(days = 7) {
    const response = await this.get(`/trends?days=${Math.min(Math.max(days, 1), 30)}`);
    return response.data?.data || response.data;
  }

  async healthCheck() {
    try {
      const response = await this.http.get('/health');
      return response.data;
    } catch {
      return { status: 'offline' };
    }
  }

  async getSyncStatus() {
    return {
      isOnline: this.isOnline,
      ...(await OfflineDatabase.getSyncStatus()),
      ...(await OfflineDatabase.getQueueStats()),
    };
  }

  async manualSync() {
    return this.syncManager.syncCases(this.isOnline);
  }

  isOnlineMode(): boolean {
    return this.isOnline;
  }

  async get(path: string) {
    return this.http.get(path);
  }

  async post(path: string, data?: unknown) {
    return this.http.post(path, data);
  }

  async put(path: string, data?: unknown) {
    return this.http.put(path, data);
  }

  async delete(path: string) {
    return this.http.delete(path);
  }

  private async autoSync() {
    const unsynced = await OfflineDatabase.getUnsyncedCases();
    if (unsynced.length > 0) {
      await this.syncManager.syncCases(true);
    }
  }

  private getOfflineFacilities(location: { latitude: number; longitude: number }, limit = 5) {
    const facilities = [
      {
        id: 'KDH',
        name: 'Karoi District Hospital',
        type: 'District Hospital',
        region: 'Karoi Urban Region',
        coordinates: { lat: -16.81, lng: 29.7 },
      },
      {
        id: 'MGJ',
        name: 'Magunje District Hospital',
        type: 'District Hospital',
        region: 'Magunje Region',
        coordinates: { lat: -16.4, lng: 29.35 },
      },
      {
        id: 'CHT',
        name: 'Chitindiva Clinic',
        type: 'Clinic',
        region: 'Chitindiva Region',
        coordinates: { lat: -16.42, lng: 29.81 },
      },
      {
        id: 'KAZ',
        name: 'Kazangarare Clinic',
        type: 'Clinic',
        region: 'Kazangarare Region',
        coordinates: { lat: -16.61, lng: 29.55 },
      },
      {
        id: 'KBV',
        name: 'Kebvunde Clinic',
        type: 'Clinic',
        region: 'Kebvunde Region',
        coordinates: { lat: -16.53, lng: 29.7 },
      },
      {
        id: 'TEN',
        name: 'Tengwe Clinic',
        type: 'Clinic',
        region: 'Tengwe Region',
        coordinates: { lat: -16.82, lng: 29.38 },
      },
      {
        id: 'CHI',
        name: 'Chidamoyo Mission Hospital',
        type: 'Mission Hospital',
        region: 'Chidamoyo Region',
        coordinates: { lat: -16.72, lng: 29.56 },
      },
    ];

    return facilities
      .map((facility) => {
        const distanceKm = this.distanceKm(
          location.latitude,
          location.longitude,
          facility.coordinates.lat,
          facility.coordinates.lng
        );
        const bearingDegrees = this.bearing(
          location.latitude,
          location.longitude,
          facility.coordinates.lat,
          facility.coordinates.lng
        );
        return {
          ...facility,
          distanceKm,
          offlineRoute: {
            mode: 'offline',
            routeType: 'direct-clinic-link',
            distanceKm,
            bearingDegrees,
            steps: [
              `Travel toward bearing ${bearingDegrees} degrees from the reported location.`,
              `Estimated direct distance is ${distanceKm} km; use the safest available road.`,
              `Confirm arrival at ${facility.name}.`,
            ],
          },
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);
  }

  private distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const radius = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Number((radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
  }

  private bearing(lat1: number, lng1: number, lat2: number, lng2: number) {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const toDeg = (value: number) => (value * 180) / Math.PI;
    const startLat = toRad(lat1);
    const endLat = toRad(lat2);
    const deltaLng = toRad(lng2 - lng1);
    const y = Math.sin(deltaLng) * Math.cos(endLat);
    const x =
      Math.cos(startLat) * Math.sin(endLat) -
      Math.sin(startLat) * Math.cos(endLat) * Math.cos(deltaLng);
    return Math.round((toDeg(Math.atan2(y, x)) + 360) % 360);
  }
}

const apiClient = new ApiClient({
  baseURL: API_BASE_URL,
});

export const login = ({ passcode }: { passcode: string }) => apiClient.verifyPasscode(passcode);
export const verifyAuth = () => apiClient.verifyAuth();
export const logout = () => apiClient.logout();
export { apiClient, ApiClient };
export default apiClient;
