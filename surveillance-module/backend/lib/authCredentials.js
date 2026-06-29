const DEFAULT_ADMIN_PASSWORD = 'admin2026';
const DEFAULT_ADMIN_PASSCODE = 'admin2026'; // Admin can also login via passcode on mobile
const DEFAULT_CHW_PASSCODE = '2026';

const present = (value) => typeof value === 'string' && value.trim().length > 0;

export function verifyCredentials({ passcode, password, env = process.env } = {}) {
  const adminPassword = env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
  const adminPasscode = env.ADMIN_PASSCODE || DEFAULT_ADMIN_PASSCODE;
  const chwPasscode = env.CHW_PASSCODE || DEFAULT_CHW_PASSCODE;

  if (
    (present(password) && password === adminPassword) ||
    (present(passcode) && passcode === adminPasscode)
  ) {
    return {
      authenticated: true,
      role: 'admin',
      credentialType: present(password) ? 'password' : 'passcode',
      user: {
        id: 'admin',
        name: 'System Administrator',
        role: 'admin'
      }
    };
  }

  if (present(passcode) && passcode === chwPasscode) {
    return {
      authenticated: true,
      role: 'health_worker',
      credentialType: 'passcode',
      user: {
        id: 'chw-default',
        name: 'CHW Agent',
        role: 'health_worker'
      }
    };
  }

  return {
    authenticated: false,
    code: 'INVALID_CREDENTIALS'
  };
}
