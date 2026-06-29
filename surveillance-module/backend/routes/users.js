/**
 * User Management Routes
 * Handles CHW registration, statistics, and activity tracking
 */

import express from 'express';
import { readAll } from '../lib/db.js';

const router = express.Router();

// In-memory user store
let users = [];

const defaultUsers = [
  {
    id: 'chw-default',
    name: 'CHW Agent',
    facility: 'Rural Health AI Field Unit',
    district: 'Hurungwe District',
    role: 'health_worker',
    joinDate: '2026-06-01T00:00:00.000Z',
    isActive: true,
    lastActivity: null,
    language: 'en'
  },
  {
    id: 'admin',
    name: 'System Administrator',
    facility: 'Disease Surveillance Command',
    district: 'Hurungwe District',
    role: 'admin',
    joinDate: '2026-06-01T00:00:00.000Z',
    isActive: true,
    lastActivity: null,
    language: 'en'
  }
];

function findUser(userId) {
  return users.find(u => u.id === userId)
    || defaultUsers.find(u => u.id === userId)
    || (userId?.startsWith('session_') ? defaultUsers[0] : null);
}

function getCasesForUser(cases, userId, user) {
  if (user?.role === 'admin') {
    return cases;
  }

  const effectiveUserId = user?.id || userId;
  return cases.filter(c => c.userId === effectiveUserId || (!c.userId && effectiveUserId === 'chw-default'));
}

function groupCount(items, keySelector) {
  return items.reduce((acc, item) => {
    const key = keySelector(item) || 'Unspecified';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function buildDailyTimeline(cases, days = 14) {
  const today = new Date();
  const buckets = Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - 1 - index));
    return {
      date: date.toISOString().slice(0, 10),
      count: 0
    };
  });

  const byDate = Object.fromEntries(buckets.map(day => [day.date, day]));
  cases.forEach(c => {
    const date = new Date(c.timestamp || c.createdAt || Date.now()).toISOString().slice(0, 10);
    if (byDate[date]) {
      byDate[date].count += 1;
    }
  });

  return buckets;
}

// GET: List all users (admin only)
router.get('/', async (req, res) => {
  try {
    const cases = await readAll();
    const knownUsers = [...defaultUsers, ...users.filter(u => !defaultUsers.some(d => d.id === u.id))];
    const userStats = knownUsers.map(u => ({
      id: u.id,
      name: u.name,
      facility: u.facility,
      district: u.district,
      role: u.role || 'chw',
      joinDate: u.joinDate,
      isActive: u.isActive,
      lastActivity: u.lastActivity,
      totalCases: getCasesForUser(cases, u.id, u).length,
    }));

    res.json({
      success: true,
      data: userStats,
      meta: {
        total: knownUsers.length,
        active: knownUsers.filter(u => u.isActive).length,
      },
    });
  } catch (error) {
    console.error('GET /users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST: Register new CHW
router.post('/register', (req, res) => {
  try {
    const { name, facility, district, passcode } = req.body;

    if (!name || !facility || !district || !passcode) {
      return res.status(400).json({
        error: 'Missing required fields: name, facility, district, passcode',
      });
    }

    const userId = `chw-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const newUser = {
      id: userId,
      name,
      facility,
      district,
      passcode,
      role: 'chw',
      joinDate: new Date().toISOString(),
      isActive: true,
      lastActivity: null,
      deviceId: null,
      language: 'en',
    };

    users.push(newUser);

    res.status(201).json({
      success: true,
      data: {
        id: userId,
        name,
        message: 'CHW registered successfully',
      },
    });
  } catch (error) {
    console.error('POST /users/register error:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// POST: Log user session / activity
router.post('/:userId/session', (req, res) => {
  try {
    const { userId } = req.params;
    const { deviceId, appVersion } = req.body;

    const user = users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.lastActivity = new Date().toISOString();
    user.isActive = true;
    if (deviceId) user.deviceId = deviceId;
    if (appVersion) user.appVersion = appVersion;

    res.json({
      success: true,
      data: {
        userId,
        sessionStart: user.lastActivity,
        message: 'Session logged',
      },
    });
  } catch (error) {
    console.error('POST /users/:userId/session error:', error);
    res.status(500).json({ error: 'Failed to log session' });
  }
});

// GET: User statistics
router.get('/:userId/stats', async (req, res) => {
  try {
    const { userId } = req.params;
    const cases = await readAll();

    const user = findUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userCases = getCasesForUser(cases, userId, user);
    const thisMonth = userCases.filter(c => {
      const caseDate = new Date(c.timestamp);
      const now = new Date();
      return (
        caseDate.getMonth() === now.getMonth() &&
        caseDate.getFullYear() === now.getFullYear()
      );
    });

    // Calculate accuracy (if predictions exist)
    let accuracy = 0;
    const casesWithPredictions = userCases.filter(c => c.prediction?.confidence || c.predictionConfidence);
    if (casesWithPredictions.length > 0) {
      const totalConfidence = casesWithPredictions.reduce(
        (sum, c) => sum + ((c.prediction?.confidence || c.predictionConfidence || 0) * 100),
        0
      );
      accuracy = Math.round(totalConfidence / casesWithPredictions.length);
    }

    // Calculate average severity
    const severityCounts = {};
    userCases.forEach(c => {
      severityCounts[c.severity] = (severityCounts[c.severity] || 0) + 1;
    });

    const avgSeverity =
      Object.entries(severityCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ||
      'Low';

    const diseaseCounts = groupCount(userCases, c => c.disease || c.predictedDisease);
    const severityDistribution = groupCount(userCases, c => c.severity);
    const regionCounts = groupCount(userCases, c => c.region || c.clinicName);
    const topDisease = Object.entries(diseaseCounts).sort(([, a], [, b]) => b - a)[0]?.[0] || 'No signal yet';
    const highSeverity = userCases.filter(c => c.severity === 'High').length;

    res.json({
      success: true,
      data: {
        totalCasesLogged: userCases.length,
        casesThisMonth: thisMonth.length,
        accuracy,
        averageSeverity: avgSeverity,
        highSeverity,
        dailyTimeline: buildDailyTimeline(userCases),
        diseaseBreakdown: Object.entries(diseaseCounts)
          .sort(([, a], [, b]) => b - a)
          .map(([name, totalCases]) => ({ name, totalCases })),
        severityDistribution,
        regionBreakdown: Object.entries(regionCounts)
          .sort(([, a], [, b]) => b - a)
          .map(([region, totalCases]) => ({
            id: region,
            region,
            stats: {
              totalCases,
              criticalAlerts: userCases.filter(c => (c.region || c.clinicName) === region && c.severity === 'High').length,
              warningAlerts: userCases.filter(c => (c.region || c.clinicName) === region && c.severity === 'Medium').length,
              topDisease
            }
          })),
        clinicalSignals: {
          topDisease,
          activeFacility: user.facility,
          fieldCoverage: `${Object.keys(regionCounts).length} catchment${Object.keys(regionCounts).length === 1 ? '' : 's'}`,
          syncHealth: 'Live API connected on port 3000'
        },
        personalization: {
          name: user.name,
          facility: user.facility,
          district: user.district,
          joinDate: user.joinDate,
        },
        recentCases: userCases.slice(-10).reverse().map(c => ({
          id: c.id,
          disease: c.disease || c.predictedDisease,
          severity: c.severity,
          timestamp: c.timestamp,
          region: c.region,
        })),
        activity: {
          lastActivity: user.lastActivity,
          isActive: user.isActive,
          joinedDaysAgo: Math.floor(
            (new Date() - new Date(user.joinDate)) / (1000 * 60 * 60 * 24)
          ),
        },
      },
    });
  } catch (error) {
    console.error('GET /users/:userId/stats error:', error);
    res.status(500).json({ error: 'Failed to load stats' });
  }
});

// GET: User performance metrics
router.get('/:userId/performance', async (req, res) => {
  try {
    const { userId } = req.params;
    const cases = await readAll();

    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userCases = cases.filter(c => c.userId === userId);

    // Group by disease
    const diseaseBreakdown = {};
    userCases.forEach(c => {
      if (!diseaseBreakdown[c.disease]) {
        diseaseBreakdown[c.disease] = { count: 0, severities: {} };
      }
      diseaseBreakdown[c.disease].count++;
      diseaseBreakdown[c.disease].severities[c.severity] =
        (diseaseBreakdown[c.disease].severities[c.severity] || 0) + 1;
    });

    const topDiseases = Object.entries(diseaseBreakdown)
      .sort(([, a], [, b]) => b.count - a.count)
      .slice(0, 5)
      .map(([disease, data]) => ({
        disease,
        count: data.count,
        severities: data.severities,
      }));

    // Trends by week
    const weekTrends = {};
    userCases.forEach(c => {
      const date = new Date(c.timestamp);
      const week = `${date.getFullYear()}-W${Math.ceil(
        (date.getDate() - date.getDay() + 6) / 7
      )}`;
      weekTrends[week] = (weekTrends[week] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        totalCases: userCases.length,
        topDiseases,
        weeklyTrends: Object.entries(weekTrends)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([week, count]) => ({ week, count })),
        caseDistribution: {
          bySeverity: {
            Low: userCases.filter(c => c.severity === 'Low').length,
            Medium: userCases.filter(c => c.severity === 'Medium').length,
            High: userCases.filter(c => c.severity === 'High').length,
          },
          byRegion: Object.fromEntries(
            [...new Set(userCases.map(c => c.region))].map(region => [
              region,
              userCases.filter(c => c.region === region).length,
            ])
          ),
        },
      },
    });
  } catch (error) {
    console.error('GET /users/:userId/performance error:', error);
    res.status(500).json({ error: 'Failed to load performance data' });
  }
});

// DELETE: Remove a CHW user (admin only)
router.delete('/:userId', (req, res) => {
  const { userId } = req.params;

  if (userId === 'admin' || userId === 'chw-default') {
    return res.status(403).json({ error: 'Cannot delete built-in system accounts' });
  }

  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) {
    return res.status(404).json({ error: 'User not found' });
  }

  users.splice(idx, 1);
  res.json({ success: true, message: `User ${userId} deleted` });
});

// PATCH: Toggle active status / update user info (admin only)
router.patch('/:userId', (req, res) => {
  const { userId } = req.params;
  const user = users.find(u => u.id === userId) || defaultUsers.find(u => u.id === userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const { isActive, name, facility, district } = req.body;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (name) user.name = name;
  if (facility) user.facility = facility;
  if (district) user.district = district;

  res.json({ success: true, data: user });
});

export default router;

