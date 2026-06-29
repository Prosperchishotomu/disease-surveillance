# Final APK Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prepare the disease surveillance system for APK build by completing symptom suggestions, facility routing, outbreak notifications, standards-oriented reports, and UI polish.

**Architecture:** Keep the current offline-first React Native app and Express backend. Backend owns outbreak thresholds and Hurungwe facility resolution; mobile owns the case logging workflow, local facility additions, offline predictions, and route choices.

**Tech Stack:** React Native 0.73, Zustand, AsyncStorage, Axios, Express, Node test runner scripts.

---

### Task 1: Outbreak Threshold And Alert Payload

**Files:**
- Modify: `surveillance-module/backend/lib/config.js`
- Modify: `surveillance-module/backend/lib/outbreak.js`
- Test: `surveillance-module/backend/lib/outbreak.test.mjs`

- [ ] Write a failing test that 7 same-location reports in 21 days do not alert, while 8 reports do alert.
- [ ] Run the outbreak test and confirm it fails before implementation.
- [ ] Set default alert window to 21 days and critical threshold to 8.
- [ ] Group alerts by nearest clinic/location and disease/symptom cluster, not only high severity.
- [ ] Run the outbreak test and backend tests.

### Task 2: Facility Registry And Offline Routes

**Files:**
- Modify: `surveillance-module/backend/lib/anonymize.js`
- Test: `surveillance-module/backend/lib/anonymize.test.mjs`
- Modify: `SurveillanceMobileApp/src/api/client.ts`
- Modify: `SurveillanceMobileApp/src/api/offlineDb.js`

- [ ] Add tests proving Hurungwe nearby facilities are sorted by distance and include route steps.
- [ ] Expand Hurungwe medical facilities in the backend registry.
- [ ] Add mobile APIs for nearby facilities and pending facility verification.
- [ ] Persist user-added facilities locally as pending verification until online sync is possible.

### Task 3: Rich Symptom Vocabulary And Suggestions

**Files:**
- Modify: `SurveillanceMobileApp/src/api/offlinePredictor.js`
- Modify: `SurveillanceMobileApp/src/api/client.ts`
- Test: `surveillance-module/backend/lib/symptomModel.test.mjs`

- [ ] Add tests or assertions for symptom typo/synonym suggestions.
- [ ] Expand offline disease and symptom vocabulary from the dataset-facing backend model.
- [ ] Add `suggestSymptoms` support in the mobile API using backend when online and offline predictor when not.

### Task 4: Mobile Case Workflow And Report Quality

**Files:**
- Modify: `SurveillanceMobileApp/src/screens/CaseLogScreen.tsx`
- Modify: `SurveillanceMobileApp/src/api/store.ts`
- Modify: `SurveillanceMobileApp/src/types/index.ts`

- [ ] Replace the placeholder Add alert with a complete mobile case form.
- [ ] Add symptom autocomplete chips, severity, notes, approximate user location, nearest facilities, route choices, and pending facility addition.
- [ ] Submit reports with symptoms, prediction metadata, selected facility, and medical-standard fields.
- [ ] Use stable card/form dimensions and responsive wrapping to prevent overlaps.

### Task 5: Verification

**Files:**
- Use existing test/build scripts.

- [ ] Run backend unit tests.
- [ ] Run mobile TypeScript/lint/build verification available locally.
- [ ] Report any build blockers with exact command output.
