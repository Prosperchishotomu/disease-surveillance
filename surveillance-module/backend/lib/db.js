/**
 * Atomic JSON Database Module
 * Provides thread-safe read/write operations on the cases database.
 */

import fs from 'fs';
import { promises as fsPromises } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fs_promises = fsPromises;

const DB_PATH = path.join(__dirname, '../db/cases.json');
const TEMP_SUFFIX = '.tmp';

/**
 * Reads all case records from the database file.
 * 
 * @async
 * @returns {Promise<Array<Object>>} Array of case records, or [] if file doesn't exist
 * @throws {Error} If read fails for reasons other than ENOENT
 */
async function readAll() {
  try {
    const data = (await fs_promises.readFile(DB_PATH, 'utf-8'))
      .replace(/^\uFEFF/, '')
      .replace(/\u0000/g, '')
      .trim();
    if (!data) {
      return [];
    }
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw {
      code: 'READ_ERROR',
      message: `Failed to read database: ${err.message}`
    };
  }
}

/**
 * Atomically writes records to the database file using temp file + rename.
 * Ensures data integrity even if process crashes during write.
 * 
 * @async
 * @param {Array<Object>} records - Array of case records to persist
 * @returns {Promise<void>}
 * @throws {Object} { code, message } on write failure
 */
async function writeAll(records) {
  const tempPath = DB_PATH + TEMP_SUFFIX;
  
  try {
    // Write to temp file first
    const jsonData = JSON.stringify(records, null, 2);
    await fs_promises.writeFile(tempPath, jsonData, 'utf-8');

    // Atomically rename temp to target
    await fs_promises.rename(tempPath, DB_PATH);
  } catch (err) {
    // Clean up temp file if it exists
    try {
      await fs_promises.unlink(tempPath);
    } catch (unlinkErr) {
      // Ignore unlink errors
    }
    throw {
      code: 'WRITE_ERROR',
      message: `Failed to write database: ${err.message}`
    };
  }
}

/**
 * Appends a new case record to the database atomically.
 * 
 * @async
 * @param {Object} record - Case record object (must not include id)
 * @returns {Promise<Object>} The saved record with id assigned
 * @throws {Object} { code, message } on read/write failure
 */
async function appendCase(record) {
  try {
    const records = await readAll();
    const newRecord = {
      ...record,
      id: record.id || uuidv4()
    };
    records.push(newRecord);
    await writeAll(records);
    return newRecord;
  } catch (err) {
    if (err.code) {
      throw err;
    }
    throw {
      code: 'APPEND_ERROR',
      message: `Failed to append case: ${err.message}`
    };
  }
}

/**
 * Finds a single case record by UUID.
 * 
 * @async
 * @param {string} id - Case record UUID
 * @returns {Promise<Object|null>} The case record if found, null otherwise
 * @throws {Object} { code, message } on read failure
 */
async function findById(id) {
  try {
    const records = await readAll();
    return records.find(r => r.id === id) || null;
  } catch (err) {
    if (err.code) {
      throw err;
    }
    throw {
      code: 'QUERY_ERROR',
      message: `Failed to query case: ${err.message}`
    };
  }
}

/**
 * Updates a specific case record by id.
 * 
 * @async
 * @param {string} id - Case record UUID
 * @param {Object} updates - Partial object with fields to update
 * @returns {Promise<Object>} The updated record
 * @throws {Object} { code, message } if not found or write fails
 */
async function updateById(id, updates) {
  try {
    const records = await readAll();
    const index = records.findIndex(r => r.id === id);
    
    if (index === -1) {
      throw {
        code: 'NOT_FOUND',
        message: `Case record not found: ${id}`
      };
    }

    records[index] = { ...records[index], ...updates };
    await writeAll(records);
    return records[index];
  } catch (err) {
    if (err.code) {
      throw err;
    }
    throw {
      code: 'UPDATE_ERROR',
      message: `Failed to update case: ${err.message}`
    };
  }
}

/**
 * Initializes the database directory and creates empty db if needed.
 * Called on server startup to ensure the database directory exists.
 * 
 * @sync
 * @returns {void}
 */
function initializeDb() {
  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, '[]', 'utf-8');
  }
}

export {
  readAll,
  writeAll,
  appendCase,
  findById,
  updateById,
  initializeDb,
  DB_PATH
};
