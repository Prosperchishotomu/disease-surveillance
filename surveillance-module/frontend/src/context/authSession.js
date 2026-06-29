export function sessionToUser(session) {
  const sessionUser = session.user || {};

  return {
    ...sessionUser,
    role: session.role || sessionUser.role || 'health_worker',
    sessionStarted: session.sessionStarted,
    id: sessionUser.id || session.id
  };
}
