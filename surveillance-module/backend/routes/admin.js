/**
 * Admin Routes
 * System-wide oversight, user management, outbreak detection
 */

import express from 'express';
import { readAll } from '../lib/db.js';
import { detectOutbreaks } from '../lib/outbreak.js';

const router = express.Router();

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

// GET: Admin dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const cases = await readAll();
    const users = []; // In-memory users (would be from persistent storage in production)

    // Calculate active users (active in last 24 hours)
    const activeUsers = users.filter(u => {
      if (!u.lastActivity) return false;
      const lastActivityTime = new Date(u.lastActivity);
      const now = new Date();
      return now - lastActivityTime < 24 * 60 * 60 * 1000; // 24 hours
    });

    // Calculate cases in last 7 days
    const casesLastWeek = cases.filter(c => {
      const caseDate = new Date(c.timestamp);
      const now = new Date();
      return now - caseDate < 7 * 24 * 60 * 60 * 1000;
    });

    // Group by disease
    const topDiseases = {};
    cases.forEach(c => {
      topDiseases[c.disease] = (topDiseases[c.disease] || 0) + 1;
    });

    const topDiseasesList = Object.entries(topDiseases)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    // Group by region
    const regionalBreakdown = {};
    cases.forEach(c => {
      regionalBreakdown[c.region] = (regionalBreakdown[c.region] || 0) + 1;
    });

    const regionalList = Object.entries(regionalBreakdown)
      .sort(([, a], [, b]) => b - a)
      .map(([name, count]) => ({ name, count }));

    // Detect outbreaks
    const alerts = detectOutbreaks(cases);

    res.json({
      success: true,
      data: {
        totalUsers: users.length,
        activeUsers: activeUsers.length,
        totalCases: cases.length,
        casesLastWeek: casesLastWeek.length,
        outbreaksDetected: alerts.filter(a => a.level === 'CRITICAL').length,
        systemHealth: activeUsers.length > 0 ? 'Optimal' : 'Degraded',
        topDiseases: topDiseasesList,
        regionalBreakdown: regionalList,
        dailyTimeline: buildDailyTimeline(cases),
        userActivity: users
          .map(u => {
            const userCases = cases.filter(c => c.userId === u.id);
            return {
              id: u.id,
              name: u.name,
              facility: u.facility,
              casesLogged: userCases.length,
              lastActivity: u.lastActivity,
              isOnline:
                u.lastActivity && new Date() - new Date(u.lastActivity) < 5 * 60 * 1000,
              joinDate: u.joinDate,
              casesThisWeek: userCases.filter(
                c => new Date() - new Date(c.timestamp) < 7 * 24 * 60 * 60 * 1000
              ).length,
            };
          })
          .sort((a, b) => new Date(b.lastActivity || 0) - new Date(a.lastActivity || 0))
          .slice(0, 20),
        alerts: alerts.slice(0, 10), // Top 10 alerts
        summary: {
          criticalAlerts: alerts.filter(a => a.level === 'CRITICAL').length,
          warningAlerts: alerts.filter(a => a.level === 'WARNING').length,
          avgCasesPerUser:
            users.length > 0 ? Math.round(cases.length / users.length) : 0,
          casesPerDay: casesLastWeek.length > 0 ? Math.round(casesLastWeek.length / 7) : 0,
          dataCompleteness: users.length > 0 ? Math.round((activeUsers.length / users.length) * 100) : 0,
        },
      },
    });
  } catch (error) {
    console.error('GET /admin/stats error:', error);
    res.status(500).json({ error: 'Failed to load admin stats' });
  }
});

// GET: Detailed outbreak analysis
router.get('/outbreaks', async (req, res) => {
  try {
    const cases = await readAll();

    const alerts = detectOutbreaks(cases);

    // Get detailed info for each outbreak
    const outbreakDetails = alerts.map(alert => {
      const outbreakCases = cases.filter(
        c => c.disease === alert.disease && c.region === alert.region
      );

      // Timeline
      const timeline = {};
      outbreakCases.forEach(c => {
        const date = new Date(c.timestamp).toISOString().split('T')[0];
        timeline[date] = (timeline[date] || 0) + 1;
      });

      // Severity breakdown
      const severities = {
        Low: 0,
        Medium: 0,
        High: 0,
      };
      outbreakCases.forEach(c => {
        severities[c.severity] = (severities[c.severity] || 0) + 1;
      });

      return {
        ...alert,
        casesInOutbreak: outbreakCases.length,
        severityBreakdown: severities,
        timeline: Object.entries(timeline)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, count]) => ({ date, count })),
        affectedClinics: [
          ...new Set(outbreakCases.map(c => c.clinic || 'Unknown')),
        ],
        recommendations:
          alert.level === 'CRITICAL'
            ? [
                'IMMEDIATE: Initiate outbreak investigation',
                'Increase surveillance frequency',
                'Prepare isolation facilities',
                'Coordinate with health authorities',
              ]
            : [
                'Monitor trend closely',
                'Prepare response resources',
                'Alert healthcare workers',
                'Consider enhanced surveillance',
              ],
      };
    });

    res.json({
      success: true,
      data: {
        totalOutbreaks: outbreakDetails.length,
        criticalOutbreaks: outbreakDetails.filter(a => a.level === 'CRITICAL').length,
        outbreaks: outbreakDetails.sort((a, b) => b.count - a.count),
        meta: {
          lastUpdate: new Date().toISOString(),
          dataSource: 'Real-time case surveillance',
        },
      },
    });
  } catch (error) {
    console.error('GET /admin/outbreaks error:', error);
    res.status(500).json({ error: 'Failed to load outbreak data' });
  }
});

// GET: User management - detailed view
router.get('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cases = await readAll();

    // In-memory users storage (would be from persistent store in production)
    const user = null; // Placeholder for user lookup
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userCases = cases.filter(c => c.userId === userId);

    res.json({
      success: true,
      data: {
        user: {
          id: user?.id || userId,
          name: user?.name || 'Unknown',
          facility: user?.facility || 'Unknown',
          district: user?.district || 'Unknown',
          role: user?.role || 'chw',
          joinDate: user?.joinDate || new Date().toISOString(),
          lastActivity: user?.lastActivity || null,
          isActive: user?.isActive || false,
          deviceId: user?.deviceId || null,
          appVersion: user?.appVersion || null,
        },
        statistics: {
          totalCasesLogged: userCases.length,
          casesThisMonth: userCases.filter(c => {
            const caseDate = new Date(c.timestamp);
            const now = new Date();
            return (
              caseDate.getMonth() === now.getMonth() &&
              caseDate.getFullYear() === now.getFullYear()
            );
          }).length,
          averageSeverity: {
            Low: userCases.filter(c => c.severity === 'Low').length,
            Medium: userCases.filter(c => c.severity === 'Medium').length,
            High: userCases.filter(c => c.severity === 'High').length,
          },
          topDiseases: Object.entries(
            userCases.reduce((acc, c) => {
              acc[c.disease] = (acc[c.disease] || 0) + 1;
              return acc;
            }, {})
          )
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([disease, count]) => ({ disease, count })),
        },
        recentCases: userCases.slice(-10).reverse(),
      },
    });
  } catch (error) {
    console.error('GET /admin/users/:userId error:', error);
    res.status(500).json({ error: 'Failed to load user details' });
  }
});

// POST: Send alert to CHW
router.post('/send-alert/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const { title, message, type = 'outbreak' } = req.body;

    const alert = {
      id: `alert-${Date.now()}`,
      userId,
      title,
      message,
      type,
      createdAt: new Date().toISOString(),
      acknowledged: false,
    };

    // TODO: Store alert to persistent storage
    // TODO: Send push notification to mobile app

    res.json({
      success: true,
      data: { alertId: alert.id, message: 'Alert created' },
    });
  } catch (error) {
    console.error('POST /admin/send-alert error:', error);
    res.status(500).json({ error: 'Failed to send alert' });
  }
});

// GET: System metrics
router.get('/metrics', async (req, res) => {
  try {
    const cases = await readAll();
    const users = []; // In-memory users

    // Calculate metrics for different time periods
    const now = new Date();
    const oneWeekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const casesLastWeek = cases.filter(c => new Date(c.timestamp) > oneWeekAgo);
    const casesLastMonth = cases.filter(c => new Date(c.timestamp) > oneMonthAgo);

    const activeUsersLast7Days = users.filter(
      u =>
        u.lastActivity && new Date(u.lastActivity) > oneWeekAgo
    );

    res.json({
      success: true,
      data: {
        cases: {
          total: cases.length,
          lastWeek: casesLastWeek.length,
          lastMonth: casesLastMonth.length,
          daily: Math.round(casesLastWeek.length / 7),
        },
        users: {
          total: users.length,
          active: users.filter(u => u.isActive).length,
          activeLastWeek: activeUsersLast7Days.length,
          newThisMonth: users.filter(
            u => new Date(u.joinDate) > oneMonthAgo
          ).length,
        },
        facilities: {
          total: [...new Set(users.map(u => u.facility))].length,
          districts: [...new Set(users.map(u => u.district))].length,
        },
        dataQuality: {
          casesWithLocation:
            cases.filter(c => c.userLocation).length / cases.length || 0,
          casesWithSeverity:
            cases.filter(c => c.severity).length / cases.length || 0,
          casesWithSymptoms:
            cases.filter(c => c.prediction?.symptoms).length /
              cases.length ||
            0,
        },
      },
    });
  } catch (error) {
    console.error('GET /admin/metrics error:', error);
    res.status(500).json({ error: 'Failed to load metrics' });
  }
});

export default router;
