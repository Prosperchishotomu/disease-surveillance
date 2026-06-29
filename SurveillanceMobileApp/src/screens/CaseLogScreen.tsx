import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { apiClient } from '../api/client';
import { useCasesStore } from '../api/store';

type Severity = 'Low' | 'Medium' | 'High';

const DEFAULT_LOCATION = {
  latitude: -16.81,
  longitude: 29.7,
};

const CaseLogScreen: React.FC = () => {
  const { cases, loading, fetchCases, addCase } = useCasesStore();
  const [symptomText, setSymptomText] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [severity, setSeverity] = useState<Severity>('Medium');
  const [notes, setNotes] = useState('');
  const [latitude, setLatitude] = useState(String(DEFAULT_LOCATION.latitude));
  const [longitude, setLongitude] = useState(String(DEFAULT_LOCATION.longitude));
  const [facilities, setFacilities] = useState<any[]>([]);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [newFacilityName, setNewFacilityName] = useState('');

  const userLocation = useMemo(() => {
    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);
    return {
      latitude: Number.isFinite(parsedLat) ? parsedLat : DEFAULT_LOCATION.latitude,
      longitude: Number.isFinite(parsedLng) ? parsedLng : DEFAULT_LOCATION.longitude,
    };
  }, [latitude, longitude]);

  const selectedFacility =
    facilities.find((facility) => facility.id === selectedFacilityId) || facilities[0];

  const loadFacilities = async (location = userLocation) => {
    const data = await apiClient.getNearbyFacilities(location, 6);
    setFacilities(data);
    setSelectedFacilityId(data[0]?.id || null);
  };

  useEffect(() => {
    const load = setTimeout(async () => {
      if (!symptomText.trim()) {
        setSuggestions([]);
        return;
      }
      const data = await apiClient.suggestSymptoms(symptomText);
      setSuggestions(data.slice(0, 8));
    }, 180);
    return () => clearTimeout(load);
  }, [symptomText]);

  const addSymptom = (symptom: any) => {
    const key = symptom.key || symptom.normalized || symptom.label || symptom;
    if (!key || selectedSymptoms.includes(key)) return;
    setSelectedSymptoms((current) => [...current, key]);
    setSymptomText('');
    setSuggestions([]);
  };

  const removeSymptom = (symptom: string) => {
    setSelectedSymptoms((current) => current.filter((item) => item !== symptom));
  };

  const runPrediction = async () => {
    if (selectedSymptoms.length === 0) {
      Alert.alert('Symptoms required', 'Add at least one symptom before prediction.');
      return null;
    }
    const result = await apiClient.predictDisease(selectedSymptoms, severity, {
      userLocation,
      source: 'mobile-prediction-preview',
      logCase: false,
    });
    setPrediction(result);
    return result;
  };

  const submitCase = async () => {
    if (selectedSymptoms.length === 0) {
      Alert.alert('Symptoms required', 'Add symptoms reported by the user.');
      return;
    }

    setSubmitting(true);
    try {
      const result = prediction || (await runPrediction());
      await addCase({
        predictedDisease: result?.predictedDisease || 'Unknown',
        disease: result?.predictedDisease || 'Unknown',
        severity,
        userLocation,
        symptoms: selectedSymptoms,
        notes,
        selectedFacility,
        prediction: {
          confidence: result?.confidence || null,
          symptoms: result?.inputSymptoms || selectedSymptoms,
          corrections: result?.corrections || [],
          topPredictions: result?.topPredictions || [],
        },
        reportStandard: {
          format: 'IDSR-compatible minimum case notification',
          reporterRole: 'logged-in mobile user',
          eventDate: new Date().toISOString(),
          requiredFieldsCompleted: [
            'symptoms',
            'severity',
            'location',
            'suspectedDisease',
            'facilityReferral',
          ],
        },
      });
      Alert.alert(
        'Report saved',
        'The case report was saved and will sync if the phone is offline.'
      );
      setSelectedSymptoms([]);
      setPrediction(null);
      setNotes('');
      fetchCases();
    } catch (error: any) {
      Alert.alert('Could not save report', error.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const addPendingFacility = async () => {
    if (!newFacilityName.trim()) {
      Alert.alert('Facility name required', 'Enter the facility name before adding it.');
      return;
    }
    const pending = await apiClient.addPendingFacility({
      name: newFacilityName.trim(),
      type: 'Medical facility',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
      notes: 'Added from mobile case workflow; verify coordinates when online.',
    });
    setFacilities((current) => [
      {
        id: pending.id,
        name: pending.name,
        type: pending.type,
        region: 'Pending verification',
        distanceKm: 0,
        pendingVerification: true,
        offlineRoute: {
          steps: [
            'Facility added locally. Verify location when the device is connected to the network.',
          ],
        },
      },
      ...current,
    ]);
    setSelectedFacilityId(pending.id);
    setNewFacilityName('');
  };

  const formatSymptom = (symptom: string) => symptom.replace(/_/g, ' ');

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Case Reports</Text>
          <Text style={styles.headerSub}>IDSR-ready mobile notification</Text>
        </View>
        <View style={styles.caseBadge}>
          <Text style={styles.caseCount}>{cases?.length || 0}</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>SYMPTOMS & OBSERVATIONS</Text>
        <TextInput
          value={symptomText}
          onChangeText={setSymptomText}
          placeholder="Start typing: fever, cough, diarrhoea..."
          placeholderTextColor="#9ca3af"
          style={styles.input}
        />
        {suggestions.length > 0 && (
          <View style={styles.suggestionWrap}>
            {suggestions.map((item) => (
              <TouchableOpacity
                key={item.key || item.label}
                style={styles.suggestionChip}
                onPress={() => addSymptom(item)}
              >
                <Text style={styles.suggestionText}>{item.label || formatSymptom(item.key)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={styles.chipWrap}>
          {selectedSymptoms.map((symptom) => (
            <TouchableOpacity
              key={symptom}
              style={styles.selectedChip}
              onPress={() => removeSymptom(symptom)}
            >
              <Text style={styles.selectedChipText}>{formatSymptom(symptom)} ✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>SEVERITY LEVEL</Text>
        <View style={styles.segmented}>
          {(['Low', 'Medium', 'High'] as Severity[]).map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.segment, severity === item && styles.segmentActive]}
              onPress={() => setSeverity(item)}
            >
              <Text style={[styles.segmentText, severity === item && styles.segmentTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>LOCATION OVERRIDE</Text>
          <TouchableOpacity onPress={() => loadFacilities()} style={styles.smallButton}>
            <Text style={styles.smallButtonText}>FIND CLINICS</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.locationGrid}>
          <TextInput
            value={latitude}
            onChangeText={setLatitude}
            keyboardType="numeric"
            style={styles.inputHalf}
            placeholder="Latitude"
            placeholderTextColor="#9ca3af"
          />
          <TextInput
            value={longitude}
            onChangeText={setLongitude}
            keyboardType="numeric"
            style={styles.inputHalf}
            placeholder="Longitude"
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>REFERRAL FACILITY</Text>
        {facilities.map((facility) => (
          <TouchableOpacity
            key={facility.id}
            style={[
              styles.facilityCard,
              selectedFacilityId === facility.id && styles.facilitySelected,
            ]}
            onPress={() => setSelectedFacilityId(facility.id)}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.facilityName}>{facility.name}</Text>
              <Text style={styles.distance}>{facility.distanceKm ?? 0} km</Text>
            </View>
            <Text style={styles.facilityMeta}>
              {facility.type} • {facility.region}
            </Text>
            {(facility.offlineRoute?.steps || []).slice(0, 2).map((step: string, index: number) => (
              <Text key={index} style={styles.routeStep}>
                {index + 1}. {step}
              </Text>
            ))}
          </TouchableOpacity>
        ))}
        <View style={styles.addFacilityRow}>
          <TextInput
            value={newFacilityName}
            onChangeText={setNewFacilityName}
            placeholder="Add unlisted facility..."
            placeholderTextColor="#9ca3af"
            style={[styles.input, styles.addFacilityInput]}
          />
          <TouchableOpacity style={styles.addFacilityButton} onPress={addPendingFacility}>
            <Text style={styles.addFacilityButtonText}>ADD</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>CLINICAL NOTES</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Onset date, exposure, vitals, referral notes..."
          placeholderTextColor="#9ca3af"
          multiline
          maxLength={300}
          style={[styles.input, styles.notes]}
        />
        
        {/* Prediction Display (Confidence hidden) */}
        {prediction && (
          <View style={styles.predictionBox}>
            <Text style={styles.predictionLabel}>PREDICTED PATHOLOGY</Text>
            <Text style={styles.predictionTitle}>
              {prediction.predictedDisease}
            </Text>
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={runPrediction}>
            <Text style={styles.secondaryButtonText}>PREDICT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={submitCase} disabled={submitting}>
            <Text style={styles.primaryButtonText}>
              {submitting ? 'SAVING...' : 'SUBMIT REPORT'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>RECENT REPORTS</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#2563eb" />
        ) : cases && cases.length > 0 ? (
          cases
            .slice(-6)
            .reverse()
            .map((caseItem: any, index: number) => (
              <View key={caseItem.id || index} style={styles.reportRow}>
                <View>
                  <Text style={styles.reportTitle}>
                    {caseItem.disease || caseItem.predictedDisease}
                  </Text>
                  <Text style={styles.reportMeta}>
                    {caseItem.clinicName || caseItem.region || 'Pending sync'}
                  </Text>
                </View>
                <View style={[styles.severityBadge, { backgroundColor: caseItem.severity === 'High' ? '#fee2e2' : caseItem.severity === 'Medium' ? '#fef3c7' : '#dcfce7' }]}>
                  <Text style={[styles.severityText, { color: caseItem.severity === 'High' ? '#dc2626' : caseItem.severity === 'Medium' ? '#d97706' : '#166534' }]}>
                    {caseItem.severity}
                  </Text>
                </View>
              </View>
            ))
        ) : (
          <Text style={styles.emptyText}>No cases recorded yet.</Text>
        )}
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    zIndex: 10,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  headerSub: { marginTop: 4, fontSize: 13, color: '#64748b', fontWeight: '500' },
  caseBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  caseCount: {
    fontSize: 18,
    color: '#2563eb',
    fontWeight: '800',
  },
  panel: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#94a3b8', letterSpacing: 1.2, marginBottom: 12 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    fontSize: 15,
  },
  suggestionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  suggestionChip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  suggestionText: { color: '#1d4ed8', fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, minHeight: 8 },
  selectedChip: {
    borderRadius: 8,
    backgroundColor: '#0f172a',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedChipText: { color: '#ffffff', fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  segmented: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  segmentText: { color: '#64748b', fontWeight: '600', fontSize: 14 },
  segmentTextActive: { color: '#ffffff' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  smallButton: {
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  smallButtonText: { color: '#475569', fontWeight: '700', fontSize: 11, letterSpacing: 0.5 },
  locationGrid: { flexDirection: 'row', gap: 12, marginTop: 12 },
  inputHalf: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  facilityCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  facilitySelected: { borderColor: '#3b82f6', backgroundColor: '#eff6ff', borderWidth: 1.5 },
  facilityName: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
  distance: { fontSize: 13, color: '#3b82f6', fontWeight: '800' },
  facilityMeta: { marginTop: 4, color: '#64748b', fontSize: 13 },
  routeStep: { marginTop: 8, color: '#475569', fontSize: 13, lineHeight: 18 },
  addFacilityRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  addFacilityInput: { flex: 1 },
  addFacilityButton: {
    minWidth: 70,
    borderRadius: 12,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  addFacilityButtonText: { color: '#ffffff', fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },
  notes: { minHeight: 100, textAlignVertical: 'top' },
  predictionBox: {
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    padding: 16,
    alignItems: 'center',
  },
  predictionLabel: { color: '#166534', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  predictionTitle: { color: '#14532d', fontSize: 20, fontWeight: '800' },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  secondaryButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: '#475569', fontWeight: '700', letterSpacing: 0.5 },
  primaryButton: {
    flex: 1.5,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: { color: '#ffffff', fontWeight: '700', letterSpacing: 0.5 },
  reportRow: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingVertical: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reportTitle: { color: '#0f172a', fontWeight: '700', fontSize: 15 },
  reportMeta: { color: '#64748b', marginTop: 4, fontSize: 13 },
  severityBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  severityText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  emptyText: { color: '#64748b', fontSize: 14, textAlign: 'center', marginTop: 12 },
});

export default CaseLogScreen;
