const DB_NAME = 'rural-health-offline';
const DB_VERSION = 1;
const QUEUE_STORE = 'pendingCases';
const PARAMS_STORE = 'modelParams';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'localId', autoIncrement: true });
      }

      if (!db.objectStoreNames.contains(PARAMS_STORE)) {
        db.createObjectStore(PARAMS_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

/**
 * Queue a case report for later synchronization.
 * @param {Object} caseData - Case data to queue
 * @returns {Promise<number>} The locally assigned queue ID
 */
export async function queueCase(caseData) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const record = {
      ...caseData,
      queuedAt: new Date().toISOString(),
      synced: false
    };
    const req = store.add(record);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieve all pending (unsynced) cases.
 * @returns {Promise<Array>} Array of pending case records
 */
export async function getPendingCases() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readonly');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result.filter(r => !r.synced));
    req.onerror = () => reject(req.error);
  });
}

/**
 * Mark a queued case as synced.
 * @param {number} localId - The local queue ID
 */
export async function markCaseSynced(localId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const getReq = store.get(localId);
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (!record) return resolve();
      record.synced = true;
      record.syncedAt = new Date().toISOString();
      const putReq = store.put(record);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Delete all synced cases from the queue.
 * @returns {Promise<number>} Count of deleted records
 */
export async function clearSyncedCases() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QUEUE_STORE, 'readwrite');
    const store = tx.objectStore(QUEUE_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const synced = req.result.filter(r => r.synced);
      let deleted = 0;
      for (const record of synced) {
        store.delete(record.localId);
        deleted++;
      }
      resolve(deleted);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Save model parameters (likelihoods, priors, diseases list) to IndexedDB.
 * @param {Object} params - Model parameter object from /api/model/parameters
 */
export async function cacheModelParams(params) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PARAMS_STORE, 'readwrite');
    const store = tx.objectStore(PARAMS_STORE);
    const req = store.put({ key: 'params', ...params, cachedAt: new Date().toISOString() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieve cached model parameters from IndexedDB.
 * @returns {Promise<Object|null>} Cached parameters or null
 */
export async function getCachedModelParams() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PARAMS_STORE, 'readonly');
    const store = tx.objectStore(PARAMS_STORE);
    const req = store.get('params');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Get the total count of pending (unsynced) cases.
 * @returns {Promise<number>}
 */
export async function getPendingCount() {
  const cases = await getPendingCases();
  return cases.length;
}
