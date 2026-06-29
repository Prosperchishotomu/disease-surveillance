import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readAll } from './lib/db.js';
import healthRoute from './routes/health.js';
import casesRoute from './routes/cases.js';
import alertsRoute from './routes/alerts.js';
import regionsRoute from './routes/regions.js';
import diseasesRoute from './routes/diseases.js';
import exportRoute from './routes/export.js';
import trendsRoute from './routes/trends.js';
import predictRoute from './routes/predict.js';
import facilitiesRoute from './routes/facilities.js';
import modelRoute from './routes/model.js';
import configRoute from './routes/config.js';
import authRoute from './routes/auth.js';
import usersRoute from './routes/users.js';
import adminRoute from './routes/admin.js';
import apiIndexRoute from './routes/apiIndex.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin(origin, callback) {
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: false
}));
app.use(express.json());

app.use('/api', apiIndexRoute);
app.use('/api/health', healthRoute);
app.use('/api/cases', casesRoute);
app.use('/api/log-case', casesRoute);
app.use('/api/auth', authRoute);
app.use('/api/users', usersRoute);
app.use('/api/admin', adminRoute);
app.use('/api', predictRoute);
app.use('/api/facilities', facilitiesRoute);
app.use('/api/alerts', alertsRoute);
app.use('/api/regions', regionsRoute);
app.use('/api/diseases', diseasesRoute);
app.use('/api/export', exportRoute);
app.use('/api/trends', trendsRoute);
app.use('/api/model', modelRoute);
app.use('/api/config', configRoute);

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    status: err.status || 500
  });
});

(async () => {
  try {
    const records = await readAll();
    console.log(`[OK] Database ready: ${records.length} records loaded`);
    app.listen(PORT, () => {
      console.log(`[API] Running on http://localhost:${PORT}`);
      console.log(`   -> Health: http://localhost:${PORT}/api/health`);
      console.log(`   -> Cases: http://localhost:${PORT}/api/cases`);
      console.log(`   -> Alerts: http://localhost:${PORT}/api/alerts`);
    });
  } catch (error) {
    console.error('[ERROR] Failed to start:', error.message);
    process.exit(1);
  }
})();
