const AuthListeners: Set<() => void> = new Set();

export const onAuthChange = (listener: () => void) => {
  AuthListeners.add(listener);
  return () => AuthListeners.delete(listener);
};

export const emitAuthChange = () => {
  AuthListeners.forEach((fn) => fn());
};