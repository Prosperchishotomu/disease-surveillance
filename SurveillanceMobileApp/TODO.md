# TODO

- [x] Update `App.tsx` startup/auth bootstrap to fail-safe to Login instead of crashing when AsyncStorage/native modules fail.

- [ ] Rebuild and run Android build to verify the app reaches LoginScreen.
- [ ] If still crashing, capture runtime stack trace/logcat and point to the exact failing module (likely AsyncStorage linking).

