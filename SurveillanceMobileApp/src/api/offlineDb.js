/**
 * Offline Database Handler
 * Stores cases locally and syncs them when online
 * Uses AsyncStorage for persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const CASE_QUEUE_KEY = 'offline_case_queue';
const SYNC_STATUS_KEY = 'sync_status';
const PENDING_FACILITIES_KEY = 'pending_facility_queue';

export class OfflineDatabase {
  /**
   * Add a case to the offline queue
   * @param {Object} caseData - Case data to queue
   */
  static async queueCase(caseData) {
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

      console.log(`✅ Case queued: ${queuedCase.id}`);
      return queuedCase;
    } catch (error) {
      console.error('Failed to queue case:', error);
      throw error;
    }
  }

  /**
   * Get all queued cases
   */
  static async getQueue() {
    try {
      const data = await AsyncStorage.getItem(CASE_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get queue:', error);
      return [];
    }
  }

  /**
   * Get unsynced cases
   */
  static async getUnsyncedCases() {
    try {
      const queue = await this.getQueue();
      return queue.filter((c) => !c.synced);
    } catch (error) {
      console.error('Failed to get unsynced cases:', error);
      return [];
    }
  }

  /**
   * Get sync status
   */
  static async getSyncStatus() {
    try {
      const data = await AsyncStorage.getItem(SYNC_STATUS_KEY);
      if (!data) {
        return {
          lastSync: null,
          totalSynced: 0,
          totalQueued: 0,
          syncInProgress: false,
          lastError: null,
        };
      }
      return JSON.parse(data);
    } catch (error) {
      console.error('Failed to get sync status:', error);
      return {};
    }
  }

  /**
   * Mark case as synced
   * @param {string} caseId - ID of case to mark as synced
   */
  static async markCaseSynced(caseId, serverCaseId = null) {
    try {
      const queue = await this.getQueue();
      const caseItem = queue.find((c) => c.id === caseId);

      if (caseItem) {
        caseItem.synced = true;
        caseItem.syncedAt = new Date().toISOString();
        if (serverCaseId) {
          caseItem.serverCaseId = serverCaseId;
        }

        await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(queue));

        // Update sync status
        const status = await this.getSyncStatus();
        status.lastSync = new Date().toISOString();
        status.totalSynced = (status.totalSynced || 0) + 1;
        await AsyncStorage.setItem(SYNC_STATUS_KEY, JSON.stringify(status));

        console.log(`✅ Case synced: ${caseId}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to mark case as synced:', error);
      throw error;
    }
  }

  /**
   * Mark sync as failed with retry
   * @param {string} caseId - ID of case that failed
   * @param {string} error - Error message
   */
  static async markSyncFailed(caseId, error) {
    try {
      const queue = await this.getQueue();
      const caseItem = queue.find((c) => c.id === caseId);

      if (caseItem) {
        caseItem.syncAttempts = (caseItem.syncAttempts || 0) + 1;
        caseItem.lastSyncError = error;
        caseItem.lastSyncAttempt = new Date().toISOString();

        // Don't queue retry if more than 5 attempts
        if (caseItem.syncAttempts > 5) {
          caseItem.syncFailed = true;
        }

        await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(queue));

        // Update sync status with error
        const status = await this.getSyncStatus();
        status.lastError = `${error} (attempt ${caseItem.syncAttempts})`;
        await AsyncStorage.setItem(SYNC_STATUS_KEY, JSON.stringify(status));

        console.warn(`⚠️ Case sync failed (attempt ${caseItem.syncAttempts}): ${caseId}`);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to mark sync as failed:', error);
      throw error;
    }
  }

  /**
   * Clear all synced cases (cleanup)
   */
  static async clearSyncedCases() {
    try {
      const queue = await this.getQueue();
      const unsyncedOnly = queue.filter((c) => !c.synced);
      await AsyncStorage.setItem(CASE_QUEUE_KEY, JSON.stringify(unsyncedOnly));
      console.log(`✅ Cleared ${queue.length - unsyncedOnly.length} synced cases`);
      return true;
    } catch (error) {
      console.error('Failed to clear synced cases:', error);
      throw error;
    }
  }

  /**
   * Clear entire queue
   */
  static async clearQueue() {
    try {
      await AsyncStorage.removeItem(CASE_QUEUE_KEY);
      await AsyncStorage.removeItem(SYNC_STATUS_KEY);
      console.log('✅ Queue cleared');
      return true;
    } catch (error) {
      console.error('Failed to clear queue:', error);
      throw error;
    }
  }

  /**
   * Get queue statistics
   */
  static async getQueueStats() {
    try {
      const queue = await this.getQueue();
      return {
        total: queue.length,
        synced: queue.filter((c) => c.synced).length,
        unsynced: queue.filter((c) => !c.synced).length,
        failed: queue.filter((c) => c.syncFailed).length,
        retrying: queue.filter((c) => !c.synced && c.syncAttempts > 0).length,
      };
    } catch (error) {
      console.error('Failed to get queue stats:', error);
      return {};
    }
  }

  /**
   * Export queue as JSON for debugging
   */
  static async exportQueue() {
    try {
      const queue = await this.getQueue();
      const timestamp = new Date().toISOString();
      return {
        exportedAt: timestamp,
        cases: queue,
        stats: await this.getQueueStats(),
      };
    } catch (error) {
      console.error('Failed to export queue:', error);
      throw error;
    }
  }

  static async addPendingFacility(facility) {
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
    } catch (error) {
      console.error('Failed to get pending facilities:', error);
      return [];
    }
  }
}

/**
 * Sync Manager - Handles syncing queued cases when online
 */
export class SyncManager {
  constructor(apiClient) {
    this.apiClient = apiClient;
    this.isSyncing = false;
  }

  /**
   * Start sync process
   * @param {boolean} isOnline - Whether device is online
   */
  async syncCases(isOnline) {
    if (!isOnline || this.isSyncing) {
      return { success: false, reason: 'Not online or already syncing' };
    }

    this.isSyncing = true;
    const results = {
      success: true,
      synced: 0,
      failed: 0,
      errors: [],
    };

    try {
      const unsyncedCases = await OfflineDatabase.getUnsyncedCases();
      console.log(`🔄 Starting sync for ${unsyncedCases.length} cases...`);

      for (const caseData of unsyncedCases) {
        try {
          // Attempt to sync this case
          const response = await this.apiClient.post('/log-case', {
            disease: caseData.predictedDisease,
            predictedDisease: caseData.predictedDisease || caseData.disease,
            severity: caseData.severity,
            userLocation: caseData.userLocation,
            symptoms: caseData.symptoms || [],
            notes: caseData.notes || '',
            selectedFacility: caseData.selectedFacility || null,
            reportStandard: caseData.reportStandard || null,
            source: 'mobile-offline-sync',
            queuedAt: caseData.queuedAt,
          });

          if (response.data?.data?.id) {
            // Successful sync
            await OfflineDatabase.markCaseSynced(caseData.id, response.data.data.id);
            results.synced++;
            console.log(`✅ Synced case: ${caseData.id}`);
          }
        } catch (error) {
          // Sync failed
          results.failed++;
          results.errors.push({
            caseId: caseData.id,
            error: error.message,
          });

          await OfflineDatabase.markSyncFailed(caseData.id, error.message || 'Unknown error');

          console.error(`❌ Failed to sync case ${caseData.id}:`, error.message);
        }
      }

      // Cleanup synced cases
      if (results.synced > 0) {
        await OfflineDatabase.clearSyncedCases();
      }

      console.log(`✅ Sync complete: ${results.synced} synced, ${results.failed} failed`);
    } catch (error) {
      console.error('Fatal error during sync:', error);
      results.success = false;
      results.errors.push({ general: error.message });
    } finally {
      this.isSyncing = false;
    }

    return results;
  }

  /**
   * Get sync progress
   */
  getSyncProgress() {
    return {
      isSyncing: this.isSyncing,
    };
  }
}
