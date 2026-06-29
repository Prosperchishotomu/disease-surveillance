import express from 'express';
import { verifyCredentials } from '../lib/authCredentials.js';

const router = express.Router();

router.post('/login', (req, res) => {
  try {
    const { passcode, password } = req.body || {};

    if (!passcode && !password) {
      return res.status(400).json({
        error: true,
        message: 'Password or passcode is required',
        code: 'CREDENTIALS_MISSING',
        authenticated: false
      });
    }

    const result = verifyCredentials({ passcode, password });

    if (result.authenticated) {
      return res.status(200).json({
        authenticated: true,
        message: 'Access granted',
        role: result.role,
        credentialType: result.credentialType,
        user: result.user,
        token: null
      });
    }

    return res.status(401).json({
      authenticated: false,
      message: 'Invalid credentials.',
      code: result.code
    });
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({
      error: true,
      message: 'Authentication service error',
      code: 'AUTH_ERROR'
    });
  }
});

/**
 * POST /api/auth/verify-passcode
 * Validates the CHW or Admin passcode for the mobile app.
 */
router.post('/verify-passcode', (req, res) => {
  try {
    const { passcode } = req.body || {};

    if (!passcode) {
      return res.status(400).json({
        error: true,
        message: 'Passcode is required',
        code: 'PASSCODE_MISSING',
        authenticated: false
      });
    }

    const result = verifyCredentials({ passcode });

    if (result.authenticated) {
      return res.status(200).json({
        authenticated: true,
        message: 'Access granted',
        role: result.role,
        credentialType: result.credentialType,
        user: result.user,
        token: null
      });
    }

    return res.status(401).json({
      authenticated: false,
      message: 'Invalid passcode.',
      code: 'INVALID_PASSCODE'
    });
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({
      error: true,
      message: 'Authentication service error',
      code: 'AUTH_ERROR'
    });
  }
});

/**
 * POST /api/auth/reset-passcode
 * Admin-only: reset CHW passcode or admin password.
 * Body: { adminPasscode, target: 'chw'|'admin', newPasscode }
 */
router.post('/reset-passcode', (req, res) => {
  try {
    const { adminPasscode, target, newPasscode } = req.body || {};

    // Verify the request is from admin
    const adminCheck = verifyCredentials({ passcode: adminPasscode });
    if (!adminCheck.authenticated || adminCheck.role !== 'admin') {
      return res.status(403).json({
        error: true,
        message: 'Admin credentials required to reset passcodes',
        code: 'FORBIDDEN'
      });
    }

    if (!newPasscode || String(newPasscode).trim().length < 4) {
      return res.status(400).json({ error: true, message: 'New passcode must be at least 4 characters' });
    }

    if (target === 'chw') {
      process.env.CHW_PASSCODE = String(newPasscode);
    } else if (target === 'admin') {
      process.env.ADMIN_PASSCODE = String(newPasscode);
      process.env.ADMIN_PASSWORD = String(newPasscode);
    } else {
      return res.status(400).json({ error: true, message: 'target must be "chw" or "admin"' });
    }

    return res.status(200).json({
      success: true,
      message: `${target === 'chw' ? 'CHW' : 'Admin'} passcode updated successfully. Note: resets on server restart unless persisted via .env file.`,
    });
  } catch (error) {
    console.error('Reset passcode error:', error);
    return res.status(500).json({ error: true, message: 'Failed to reset passcode' });
  }
});

export default router;

