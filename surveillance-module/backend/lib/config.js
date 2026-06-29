import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONFIG_PATH = path.join(__dirname, '../db/config.json');

const DEFAULT_CONFIG = {
  outbreakThreshold: 3,
  warningThreshold: 3,
  criticalThreshold: 5,
  windowDays: 7
};

export function getAlertConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const data = fs.readFileSync(CONFIG_PATH, 'utf-8');
      return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('[WARN] Failed to read config.json, using defaults:', err.message);
  }
  return { ...DEFAULT_CONFIG };
}

export function saveAlertConfig(config) {
  try {
    const dir = path.dirname(CONFIG_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('[ERROR] Failed to save config.json:', err.message);
    throw new Error('Failed to save configuration: ' + err.message);
  }
}
