import express from 'express';

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Rural Health AI Disease Surveillance API',
    version: '1.0.0',
    message: 'API is running. Open the web app in the frontend dev server, or use one of these API endpoints.',
    endpoints: {
      health: '/api/health',
      login: '/api/auth/login',
      cases: '/api/cases',
      logCase: '/api/log-case',
      userStats: '/api/users/chw-default/stats',
      adminStats: '/api/admin/stats',
      alerts: '/api/alerts',
      regions: '/api/regions',
      diseases: '/api/diseases',
      trends: '/api/trends',
      model: '/api/model/metadata',
      config: '/api/config/thresholds'
    }
  });
});

export default router;
