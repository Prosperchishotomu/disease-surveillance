import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosInstance } from 'axios';
import { OfflineDatabase } from './offlineDb';

const SYNC_CONFIG_KEY = 'sync_server_config';

interface SyncConfig {
  serverUrl: string;
  enabled: boolean;
  lastSync: string | null;
}

const DEFAULT_SYNC_CONFIG: SyncConfig = {
  serverUrl: '',
  enabled: false,
  lastSync: null,
};

class SyncService {
  private apiClient: AxiosInstance | null = null;
  private isSyncing = false;
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private onlineListeners: Set<(isOnline: boolean) => void> = new Set();

  constructor() {
    NetInfo.addEventListener((state: NetInfoState) => {
      const isOnline = Boolean(state.isConnected && state.isInternetReachable !== false);
      this.onlineListeners.forEach((fn) => fn(isOnline));
      if (isOnline) this.attemptSync();
    });
  }

  onOnlineStatusChange(listener: (isOnline: boolean) => void) {
    this.onlineListeners.add(listener);
    return () => this.onlineListeners.delete(listener);
  }

  async configure(config: Partial<SyncConfig>) {
    const current = await this.getConfig();
    const updated = { ...current, ...config };
    await AsyncStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(updated));
    if (updated.serverUrl && updated.enabled) {
      this.apiClient = axios.create({
        baseURL: updated.serverUrl.replace(/\/+$/, ''),
        timeout: 15000,
        headers: { 'Content-Type': 'application/json' },
      });
      this.startPeriodicSync();
    } else {
      this.apiClient = null;
      this.stopPeriodicSync();
    }
  }

  async getConfig(): Promise<SyncConfig> {
    try {
      const data = await AsyncStorage.getItem(SYNC_CONFIG_KEY);
      return data ? { ...DEFAULT_SYNC_CONFIG, ...JSON.parse(data) } : DEFAULT_SYNC_CONFIG;
    } catch {
      return DEFAULT_SYNC_CONFIG;
    }
  }

  private stopPeriodicSync() {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  private startPeriodicSync() {
    this.stopPeriodicSync();
    this.syncTimer = setInterval(() => this.attemptSync(), 5 * 60 * 1000);
  }

  async attemptSync(): Promise<{ success: boolean; synced: number; failed: number; errors: any[] }> {
    const config = await this.getConfig();
    if (!config.enabled || !config.serverUrl || !this.apiClient) {
      return { success: false, synced: 0, failed: 0, errors: [{ message: 'Sync not configured' }] };
    }
    const netState = await NetInfo.fetch();
    if (!netState.isConnected || netState.isInternetReachable === false) {
      return { success: false, synced: 0, failed: 0, errors: [{ message: 'No internet' }] };
    }
    if (this.isSyncing) {
      return { success: false, synced: 0, failed: 0, errors: [{ message: 'Already syncing' }] };
    }
    this.isSyncing = true;
    const results = { success: true, synced: 0, failed: 0, errors: [] as any[] };
    try {
      const unsyncedCases = await OfflineDatabase.getUnsyncedCases();
      for (const caseData of unsyncedCases) {
        try {
          const response = await this.apiClient.post('/cases', {
            disease: caseData.predictedDisease || caseData.disease,
            severity: caseData.severity,
            userLocation: caseData.userLocation,
            symptoms: caseData.symptoms || [],
            notes: caseData.notes || '',
            selectedFacility: caseData.selectedFacility || null,
            reportStandard: caseData.reportStandard || null,
            source: 'mobile-offline-sync',
            queuedAt: caseData.queuedAt,
          });
          const serverId = response.data?.id || response.data?.data?.id;
          await OfflineDatabase.markCaseSynced(caseData.id, serverId);
          results.synced++;
        } catch (error: any) {
          results.failed++;
          results.errors.push({ caseId: caseData.id, error: error.message || 'Unknown' });
          await OfflineDatabase.markSyncFailed(caseData.id, error.message || 'Unknown');
        }
      }
      if (results.synced > 0) await OfflineDatabase.clearSyncedCases();
      await this.configure({ lastSync: new Date().toISOString() });
    } catch (error: any) {
      results.success = false;
      results.errors.push({ general: error.message });
    } finally {
      this.isSyncing = false;
    }
    return results;
  }

  getSyncStatus() {
    return { isSyncing: this.isSyncing };
  }

  async getServerHealth(): Promise<{ online: boolean; status: string }> {
    const config = await this.getConfig();
    if (!config.serverUrl || !this.apiClient) {
      return { online: false, status: 'not_configured' };
    }
    try {
      const response = await this.apiClient.get('/health');
      return { online: true, status: response.status === 200 ? 'healthy' : 'unknown' };
    } catch {
      return { online: false, status: 'unreachable' };
    }
  }

  async checkOnlineStatus(): Promise<boolean> {
    const netState = await NetInfo.fetch();
    return Boolean(netState.isConnected && netState.isInternetReachable !== false);
  }
}

export const syncService = new SyncService();
export default syncService;
