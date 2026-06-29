import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { apiClient } from '../api/client';

const ModelScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [modelInfo, setModelInfo] = useState<any>(null);

  const fetchModelInfo = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getModelInfo();
      setModelInfo(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModelInfo();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Offline ML Model</Text>
        <Text style={styles.headerSubtitle}>Bundled Heuristic Classifier</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : modelInfo ? (
        <View style={styles.content}>
          {[
            { label: 'Model Type', value: modelInfo.type || 'Heuristic' },
            {
              label: 'Accuracy',
              value:
                modelInfo.accuracy && modelInfo.accuracy > 0
                  ? `${(modelInfo.accuracy * 100).toFixed(1)}%`
                  : 'See symptom-matching rules',
            },
            { label: 'Training Samples', value: modelInfo.trainingSamples || 'Rule-based' },
            {
              label: 'Last Updated',
              value: modelInfo.lastUpdated
                ? new Date(modelInfo.lastUpdated).toLocaleDateString()
                : 'Bundled at build time',
            },
          ].map((item, idx) => (
            <View key={idx} style={styles.infoCard}>
              <Text style={styles.infoLabel}>{item.label.toUpperCase()}</Text>
              <Text style={styles.infoValue}>{item.value}</Text>
            </View>
          ))}

          {modelInfo.diseases && modelInfo.diseases.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Diseases Classified</Text>
              <View style={styles.tagContainer}>
                {modelInfo.diseases.map((disease: string, idx: number) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>{disease}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {modelInfo.symptoms && modelInfo.symptoms.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Monitored Symptoms ({modelInfo.symptoms.length})
              </Text>
              <View style={styles.tagContainer}>
                {modelInfo.symptoms.slice(0, 20).map((s: string, idx: number) => (
                  <View key={idx} style={[styles.tag, styles.tagSymptom]}>
                    <Text style={styles.tagTextSymptom}>{s}</Text>
                  </View>
                ))}
                {modelInfo.symptoms.length > 20 && (
                  <View style={[styles.tag, styles.tagSymptom]}>
                    <Text style={styles.tagTextSymptom}>+{modelInfo.symptoms.length - 20} more</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={fetchModelInfo}>
            <Text style={styles.buttonText}>REFRESH MODEL INFO</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No model information loaded.</Text>
          <TouchableOpacity style={styles.button} onPress={fetchModelInfo}>
            <Text style={styles.buttonText}>LOAD MODEL</Text>
          </TouchableOpacity>
        </View>
      )}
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: '#64748b', fontWeight: '500' },
  loadingContainer: { padding: 60, alignItems: 'center' },
  content: { padding: 16 },
  infoCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 6,
  },
  infoValue: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  section: {
    marginTop: 8,
    marginBottom: 4,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 12, letterSpacing: 0.5 },
  tagContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tagText: { color: '#1d4ed8', fontSize: 12, fontWeight: '700' },
  tagSymptom: { backgroundColor: '#f1f5f9' },
  tagTextSymptom: { color: '#475569', fontSize: 12, fontWeight: '600' },
  emptyContainer: { flex: 1, alignItems: 'center', paddingVertical: 80 },
  emptyText: { fontSize: 15, color: '#64748b', marginBottom: 20, fontWeight: '500' },
  button: {
    marginTop: 20,
    marginHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: { color: '#ffffff', fontWeight: '800', letterSpacing: 1, fontSize: 13 },
});

export default ModelScreen;


