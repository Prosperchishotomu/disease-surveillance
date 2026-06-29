import AsyncStorage from '@react-native-async-storage/async-storage';

const CASE_QUEUE_KEY = 'offline_case_queue';
const SYNC_STATUS_KEY = 'sync_status';
const PENDING_FACILITIES_KEY = 'pending_facility_queue';

export class OfflineDatabase {
  static async queueCase(caseData: any) {
    try {
      const queue = await this.getQueue();
      const queuedCase = {
        id: `case-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        ...caseData,
        queuedAt: new Date().toISOString(),
        synced: false,
        syncAttempts: 0,
      };
      queue.push(queuedCase);
      await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(queue));
      return queuedCase;
    } catch (error) {
      console.error('Failed to queue case:', error);
      throw error;
    }
  }

  static async getQueue() {
    try {
      const data = await AsyncStorage.getItem(CASE_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  }

  static async getUnsyncedCases() {
    try {
      const queue = await this.getQueue();
      return queue.filter((c: any) => !c.synced);
    } catch { return []; }
  }

  static async getSyncStatus() {
    try {
      const data = await AsyncStorage.getItem(SYNC_STATUS_KEY);
      if (!data) return { lastSync: null, totalSynced: 0, totalQueued: 0, syncInProgress: false, lastError: null };
      return JSON.parse(data);
    } catch { return {}; }
  }

  static async markCaseSynced(caseId: string, serverCaseId: string | null = null) {
    try {
      const queue = await this.getQueue();
      const caseItem = queue.find((c: any) => c.id === caseId);
      if (caseItem) {
        caseItem.synced = true;
        caseItem.syncedAt = new Date().toISOString();
        if (serverCaseId) caseItem.serverCaseId = serverCaseId;
        await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(queue));
        const status = await this.getSyncStatus();
        status.lastSync = new Date().toISOString();
        status.totalSynced = (status.totalSynced || 0) + 1;
        await AsyncStorage.setItem(SYNC_STATUS_KEY, JSON.stringify(status));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to mark case as synced:', error);
      throw error;
    }
  }

  static async markSyncFailed(caseId: string, errorMsg: string) {
    try {
      const queue = await this.getQueue();
      const caseItem = queue.find((c: any) => c.id === caseId);
      if (caseItem) {
        caseItem.syncFailed = true;
        caseItem.lastError = errorMsg;
        caseItem.syncAttempts = (caseItem.syncAttempts || 0) + 1;
        await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(queue));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to mark sync failed:', error);
      return false;
    }
  }

  static async clearSyncedCases() {
    try {
      const queue = await this.getQueue();
      const unsyncedOnly = queue.filter((c: any) => !c.synced);
      await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(unsyncedOnly));
      return true;
    } catch (error) {
      console.error('Failed to clear synced cases:', error);
      throw error;
    }
  }

  static async clearQueue() {
    try {
      await AsyncStorage.removeItem(CASE_QUEUE_KEY);
      await AsyncStorage.removeItem(SYNC_STATUS_KEY);
      return true;
    } catch (error) {
      console.error('Failed to clear queue:', error);
      throw error;
    }
  }

  static async getQueueStats() {
    try {
      const queue = await this.getQueue();
      return {
        total: queue.length,
        synced: queue.filter((c: any) => c.synced).length,
        unsynced: queue.filter((c: any) => !c.synced).length,
        failed: queue.filter((c: any) => c.syncFailed).length,
        retrying: queue.filter((c: any) => !c.synced && c.syncAttempts > 0).length,
      };
    } catch { return {}; }
  }

  static async addPendingFacility(facility: any) {
    const queue = await this.getPendingFacilities();
    const pendingFacility = {
      id: `facility-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      ...facility,
      status: 'pending-network-verification',
      createdAt: new Date().toISOString(),
      verified: false,
    };
    queue.push(pendingFacility);
    await AsyncStorage.setItem(PENDING_FACILITIES_KEY, JSON.stringify(queue));
    return pendingFacility;
  }

  static async getPendingFacilities() {
    try {
      const data = await AsyncStorage.getItem(PENDING_FACILITIES_KEY);
      return data ? JSON.parse(data) : [];
    } catch { return []; }
  }
}