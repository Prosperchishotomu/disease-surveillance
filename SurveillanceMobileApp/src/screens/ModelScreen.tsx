import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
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
    } catch (error: any) {
      Alert.alert('Error', 'Failed to load model information');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchModelInfo();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ML Model Information</Text>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : modelInfo ? (
        <ScrollView style={styles.content}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Model Type</Text>
            <Text style={styles.infoValue}>{modelInfo.type || 'Neural Network'}</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Accuracy</Text>
            <Text style={styles.infoValue}>
              {(modelInfo.accuracy * 100).toFixed(2)}%
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Training Samples</Text>
            <Text style={styles.infoValue}>{modelInfo.trainingSamples || 'N/A'}</Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Last Updated</Text>
            <Text style={styles.infoValue}>
              {new Date(modelInfo.lastUpdated).toLocaleDateString()}
            </Text>
          </View>

          {modelInfo.symptoms && modelInfo.symptoms.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Symptoms Monitored</Text>
              {modelInfo.symptoms.map((symptom: string, index: number) => (
                <View key={index} style={styles.symptomItem}>
                  <Text style={styles.symptomText}>• {symptom}</Text>
                </View>
              ))}
            </View>
          )}

          {modelInfo.diseases && modelInfo.diseases.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Diseases Detected</Text>
              {modelInfo.diseases.map((disease: string, index: number) => (
                <View key={index} style={styles.diseaseItem}>
                  <Text style={styles.diseaseText}>• {disease}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={fetchModelInfo}>
            <Text style={styles.buttonText}>Refresh</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No model information available</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
    marginVertical: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
  },
  section: {
    marginTop: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  symptomItem: {
    backgroundColor: '#fff',
    borderRadius: 6,
    padding: 8,
    marginBottom: 4,
  },
  symptomText: {
    fontSize: 13,
    color: '#4b5563',
  },
  diseaseItem: {
    backgroundColor: '#fff',
    borderRadius: 6,
    padding: 8,
    marginBottom: 4,
  },
  diseaseText: {
    fontSize: 13,
    color: '#4b5563',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginVertical: 16,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ModelScreen;
