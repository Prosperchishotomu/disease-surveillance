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

  useEffect(() => {
    fetchCases();
    loadFacilities(DEFAULT_LOCATION);
  }, []);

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

  const loadFacilities = async (location = userLocation) => {
    const data = await apiClient.getNearbyFacilities(location, 6);
    setFacilities(data);
    setSelectedFacilityId(data[0]?.id || null);
  };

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
    const result = await apiClient.predictDisease(selectedSymptoms, severity);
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
        <Text style={styles.caseCount}>{cases?.length || 0}</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Symptoms</Text>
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
              <Text style={styles.selectedChipText}>{formatSymptom(symptom)} x</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Severity</Text>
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
          <Text style={styles.sectionTitle}>User Location</Text>
          <TouchableOpacity onPress={() => loadFacilities()} style={styles.smallButton}>
            <Text style={styles.smallButtonText}>Find Clinics</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.locationGrid}>
          <TextInput
            value={latitude}
            onChangeText={setLatitude}
            keyboardType="numeric"
            style={styles.inputHalf}
          />
          <TextInput
            value={longitude}
            onChangeText={setLongitude}
            keyboardType="numeric"
            style={styles.inputHalf}
          />
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Nearest Facilities And Routes</Text>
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
              {facility.type} - {facility.region}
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
            placeholder="Add another medical facility"
            placeholderTextColor="#9ca3af"
            style={[styles.input, styles.addFacilityInput]}
          />
          <TouchableOpacity style={styles.addFacilityButton} onPress={addPendingFacility}>
            <Text style={styles.addFacilityButtonText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Clinical Notes</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Onset date, exposure, vitals, referral notes..."
          placeholderTextColor="#9ca3af"
          multiline
          maxLength={300}
          style={[styles.input, styles.notes]}
        />
        {prediction && (
          <View style={styles.predictionBox}>
            <Text style={styles.predictionTitle}>
              Possible disease: {prediction.predictedDisease}
            </Text>
            <Text style={styles.predictionMeta}>
              Confidence:{' '}
              {Math.round((prediction.confidence || 0) * (prediction.confidence <= 1 ? 100 : 1))}%
            </Text>
          </View>
        )}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={runPrediction}>
            <Text style={styles.secondaryButtonText}>Predict</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryButton} onPress={submitCase} disabled={submitting}>
            <Text style={styles.primaryButtonText}>
              {submitting ? 'Saving...' : 'Submit Report'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Recent Reports</Text>
        {loading ? (
          <ActivityIndicator size="small" color="#2563eb" />
        ) : cases && cases.length > 0 ? (
          cases
            .slice(-6)
            .reverse()
            .map((caseItem: any, index: number) => (
              <View key={caseItem.id || index} style={styles.reportRow}>
                <Text style={styles.reportTitle}>
                  {caseItem.disease || caseItem.predictedDisease}
                </Text>
                <Text style={styles.reportMeta}>
                  {caseItem.clinicName || caseItem.region || 'Pending sync'} - {caseItem.severity}
                </Text>
              </View>
            ))
        ) : (
          <Text style={styles.emptyText}>No cases recorded yet.</Text>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef2f7' },
  header: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#dbe3ef',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#172033' },
  headerSub: { marginTop: 3, fontSize: 12, color: '#64748b' },
  caseCount: {
    minWidth: 42,
    textAlign: 'center',
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: '#2563eb',
    color: '#fff',
    fontWeight: '700',
  },
  panel: {
    marginHorizontal: 12,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#172033', marginBottom: 10 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111827',
    backgroundColor: '#fff',
  },
  suggestionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  suggestionChip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  suggestionText: { color: '#1d4ed8', fontSize: 13, textTransform: 'capitalize' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, minHeight: 8 },
  selectedChip: {
    borderRadius: 8,
    backgroundColor: '#0f766e',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  selectedChipText: { color: '#fff', fontSize: 13, textTransform: 'capitalize' },
  segmented: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  segmentText: { color: '#334155', fontWeight: '600' },
  segmentTextActive: { color: '#fff' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  smallButton: {
    borderRadius: 8,
    backgroundColor: '#0f766e',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  smallButtonText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  locationGrid: { flexDirection: 'row', gap: 8 },
  inputHalf: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: '#111827',
  },
  facilityCard: {
    borderWidth: 1,
    borderColor: '#dbe3ef',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#f8fafc',
  },
  facilitySelected: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  facilityName: { flex: 1, fontSize: 14, fontWeight: '700', color: '#172033' },
  distance: { fontSize: 12, color: '#2563eb', fontWeight: '700' },
  facilityMeta: { marginTop: 4, color: '#64748b', fontSize: 12 },
  routeStep: { marginTop: 6, color: '#475569', fontSize: 12, lineHeight: 17 },
  addFacilityRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  addFacilityInput: { flex: 1 },
  addFacilityButton: {
    minWidth: 64,
    borderRadius: 8,
    backgroundColor: '#172033',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  addFacilityButtonText: { color: '#fff', fontWeight: '700' },
  notes: { minHeight: 92, textAlignVertical: 'top' },
  predictionBox: {
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    padding: 10,
  },
  predictionTitle: { color: '#065f46', fontWeight: '700' },
  predictionMeta: { color: '#047857', marginTop: 4, fontSize: 12 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: '#2563eb', fontWeight: '700' },
  primaryButton: {
    flex: 1.4,
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  reportRow: { borderTopWidth: 1, borderTopColor: '#eef2f7', paddingVertical: 10 },
  reportTitle: { color: '#172033', fontWeight: '700' },
  reportMeta: { color: '#64748b', marginTop: 3, fontSize: 12 },
  emptyText: { color: '#64748b', fontSize: 13 },
});

export default CaseLogScreen;
