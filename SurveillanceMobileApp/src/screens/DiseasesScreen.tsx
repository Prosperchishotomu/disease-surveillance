import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import apiClient from '../api/client';

const DiseasesScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [trends, setTrends] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getDashboardData();
      setTrends(data);
    } catch (e) {
      console.log('Error fetching data for diseases', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const diseasesList = trends?.diseaseChart || [
    { disease: 'Malaria', count: 0 },
    { disease: 'Typhoid', count: 0 },
    { disease: 'Pneumonia', count: 0 },
    { disease: 'Diarrhoea', count: 0 },
    { disease: 'Flu', count: 0 },
  ];

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pathology Database</Text>
        <Text style={styles.headerSubtitle}>Tracked Endemic Diseases</Text>
      </View>

      {loading && !trends ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : (
        <View style={styles.content}>
          {diseasesList.map((disease: any, idx: number) => {
            const hasAlert = trends?.alerts?.some((a: any) => a.disease === disease.disease);
            return (
              <View key={idx} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.diseaseName}>{disease.disease}</Text>
                  {hasAlert && (
                    <View style={styles.alertBadge}>
                      <Text style={styles.alertText}>OUTBREAK</Text>
                    </View>
                  )}
                </View>
                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{disease.count}</Text>
                    <Text style={styles.statLabel}>Active Cases</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>
                      {hasAlert ? 'High' : disease.count > 10 ? 'Medium' : 'Low'}
                    </Text>
                    <Text style={styles.statLabel}>Severity</Text>
                  </View>
                </View>
                <View style={styles.guidelineBox}>
                  <Text style={styles.guidelineLabel}>CLINICAL GUIDELINES</Text>
                  <Text style={styles.guidelineText}>
                    Ensure rapid testing protocol is followed. Isolate patient if symptoms are severe. Report via IDSR immediately.
                  </Text>
                </View>
              </View>
            );
          })}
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
    zIndex: 10,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0f172a', letterSpacing: -0.5 },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: '#64748b', fontWeight: '500' },
  loadingContainer: { padding: 40, alignItems: 'center' },
  content: { padding: 16 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  diseaseName: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  alertBadge: { backgroundColor: '#fee2e2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  alertText: { color: '#dc2626', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: '#f8fafc', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#3b82f6' },
  statLabel: { fontSize: 11, color: '#64748b', marginTop: 4, fontWeight: '600', textTransform: 'uppercase' },
  guidelineBox: { backgroundColor: '#f0fdf4', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#bbf7d0' },
  guidelineLabel: { fontSize: 10, fontWeight: '800', color: '#166534', letterSpacing: 1, marginBottom: 6 },
  guidelineText: { fontSize: 13, color: '#14532d', lineHeight: 18 },
});

export default DiseasesScreen;
