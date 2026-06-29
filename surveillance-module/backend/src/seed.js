/**
 * seed.js — Populate cases.json with realistic test data
 * Run: node src/seed.js
 */

import { v4 as uuidv4 } from 'uuid';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CLINICS = [
  { id: 'clinic_chitindiva', name: 'Chitindiva Rural Health Centre', region: 'Chitindiva Region', lat: -16.4820, lng: 29.8340 },
  { id: 'clinic_kazangarare', name: 'Kazangarare Clinic', region: 'Kazangarare Region', lat: -16.5110, lng: 29.7950 },
  { id: 'clinic_kebvunde', name: 'Kebvunde Health Post', region: 'Kebvunde Region', lat: -16.4530, lng: 29.8710 },
  { id: 'clinic_hurungwe', name: 'Hurungwe District Hospital', region: 'Karoi Urban Region', lat: -16.8020, lng: 29.6850 },
  { id: 'clinic_magunje', name: 'Magunje Rural Health Centre', region: 'Magunje Region', lat: -16.2740, lng: 29.7320 }
];

const DISEASES = [
  'Malaria', 'Typhoid', 'Pneumonia', 'Diarrhoea', 'Cholera', 'Flu', 'Measles', 'Dengue'
];

const SEVERITIES = ['Low', 'Medium', 'High'];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDisease() {
  return DISEASES[randomBetween(0, DISEASES.length - 1)];
}

function randomSeverity() {
  return SEVERITIES[randomBetween(0, SEVERITIES.length - 1)];
}

function randomClinic() {
  return CLINICS[randomBetween(0, CLINICS.length - 1)];
}

function generateTestData() {
  const cases = [];
  const now = new Date();

  // Generate ~100 test records spanning past 14 days
  // Ensure enough high-severity Malaria in Chitindiva for CRITICAL alert
  // Ensure enough high-severity Typhoid in Kazangarare for WARNING alert

  // 1. Force CRITICAL alert: 7 High-severity Malaria cases in Chitindiva (past 7 days)
  for (let i = 0; i < 7; i++) {
    const days = randomBetween(0, 6);
    const timestamp = new Date(now);
    timestamp.setDate(now.getDate() - days);
    timestamp.setHours(randomBetween(8, 18));
    timestamp.setMinutes(randomBetween(0, 59));

    cases.push({
      id: uuidv4(),
      disease: 'Malaria',
      severity: 'High',
      region: 'Chitindiva Region',
      timestamp: timestamp.toISOString(),
      clinicId: 'clinic_chitindiva',
      clinicName: 'Chitindiva Rural Health Centre',
      source: 'mobile-app',
      notes: 'Seed data - CRITICAL alert trigger',
      deleted: false
    });
  }

  // 2. Force WARNING alert: 4 High-severity Typhoid cases in Kazangarare (past 7 days)
  for (let i = 0; i < 4; i++) {
    const days = randomBetween(0, 6);
    const timestamp = new Date(now);
    timestamp.setDate(now.getDate() - days);
    timestamp.setHours(randomBetween(8, 18));
    timestamp.setMinutes(randomBetween(0, 59));

    cases.push({
      id: uuidv4(),
      disease: 'Typhoid',
      severity: 'High',
      region: 'Kazangarare Region',
      timestamp: timestamp.toISOString(),
      clinicId: 'clinic_kazangarare',
      clinicName: 'Kazangarare Clinic',
      source: 'mobile-app',
      notes: 'Seed data - WARNING alert trigger',
      deleted: false
    });
  }

  // 3. Fill remaining cases with realistic distribution (~90 more records)
  const diseaseDistribution = {
    'Malaria': 30,
    'Typhoid': 15,
    'Pneumonia': 20,
    'Diarrhoea': 15,
    'Flu': 8,
    'Cholera': 2
  };

  const severityWeights = {
    'Low': 0.5,
    'Medium': 0.3,
    'High': 0.2
  };

  for (const disease of Object.keys(diseaseDistribution)) {
    for (let count = 0; count < diseaseDistribution[disease]; count++) {
      // Random severity weighted toward Low
      const rand = Math.random();
      let severity = 'Low';
      if (rand < severityWeights['High']) {
        severity = 'High';
      } else if (rand < severityWeights['High'] + severityWeights['Medium']) {
        severity = 'Medium';
      }

      // Skip if this would be a duplicate high-severity case in alert-trigger regions
      if (disease === 'Malaria' && severity === 'High' && Math.random() < 0.7) {
        continue;
      }
      if (disease === 'Typhoid' && severity === 'High' && Math.random() < 0.7) {
        continue;
      }

      const clinic = randomClinic();
      const days = randomBetween(0, 13);
      const timestamp = new Date(now);
      timestamp.setDate(now.getDate() - days);
      timestamp.setHours(randomBetween(6, 20));
      timestamp.setMinutes(randomBetween(0, 59));

      cases.push({
        id: uuidv4(),
        disease,
        severity,
        region: clinic.region,
        timestamp: timestamp.toISOString(),
        clinicId: clinic.id,
        clinicName: clinic.name,
        source: 'mobile-app',
        notes: `Seed data - ${disease}`,
        deleted: false
      });
    }
  }

  return cases.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

async function seedDatabase() {
  try {
    // Generate test data
    const testData = generateTestData();

    // Write to cases.json
    const casesPath = join(__dirname, '..', 'data', 'cases.json');
    const dataDir = join(__dirname, '..', 'data');

    // Ensure directory exists
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    // Write test data
    fs.writeFileSync(casesPath, JSON.stringify({ cases: testData }, null, 2));

    console.log(`✓ Seeded ${testData.length} test records to ${casesPath}`);
    console.log(`  - 7 CRITICAL Malaria cases in Chitindiva Region (triggers CRITICAL alert)`);
    console.log(`  - 4 WARNING Typhoid cases in Kazangarare Region (triggers WARNING alert)`);
    console.log(`  - Realistic distribution across all regions and diseases`);
    console.log(`  - Spanning past 14 days with realistic timestamps`);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase().then(() => {
  console.log('\n✓ Database seeding complete!');
  process.exit(0);
});
