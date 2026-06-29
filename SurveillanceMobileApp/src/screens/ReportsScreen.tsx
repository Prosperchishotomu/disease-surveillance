import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import apiClient from '../api/client';

const ReportsScreen: React.FC = () => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING'>('ALL');

  const fetchReports = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getLocalReports();
      setReports(data || []);
    } catch (e) {
      console.log('Error fetching reports', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchReports();
    setRefreshing(false);
  };

  const handleExport = (type: 'PDF' | 'CSV') => {
    // Simulated export functionality for demo purposes
    Alert.alert(
      `${type} Export Generated`,
      `The clinical report has been compiled successfully. In a real environment, this would open a standard share sheet to send the ${type} document.`,
      [{ text: 'OK', style: 'default' }]
    );
  };

  const filteredReports = reports.filter(r => {
    if (filter === 'ALL') return true;
    if (filter === 'CRITICAL' && r.severity === 'High') return true;
    if (filter === 'WARNING' && r.severity === 'Medium') return true;
    return false;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clinical Reports</Text>
        <Text style={styles.headerSubtitle}>Comprehensive Case History & Analytics</Text>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.filterGroup}>
          {(['ALL', 'CRITICAL', 'WARNING'] as const).map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.exportGroup}>
          <TouchableOpacity style={styles.exportBtn} onPress={() => handleExport('CSV')}>
            <Text style={styles.exportBtnText}>CSV</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.exportBtn, styles.exportBtnPdf]} onPress={() => handleExport('PDF')}>
            <Text style={[styles.exportBtnText, { color: '#fff' }]}>PDF</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading && reports.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#2ECC71" />
        </View>
      ) : filteredReports.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>🗂️</Text>
          <Text style={styles.emptyTitle}>No Records Found</Text>
          <Text style={styles.emptySubtitle}>There are no clinical cases matching this filter.</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.listContainer}
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2ECC71" />}
        >
          {filteredReports.map((item, index) => {
            const dateStr = item.timestamp 
              ? new Date(item.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
              : 'Unknown Date';
            
            const disease = item.predictedDisease || item.disease || 'Unknown Disease';
            const region = item.selectedFacility?.region || item.region || 'Unknown Region';
            
            let severityColor = '#16A34A'; // Low
            if (item.severity === 'Medium') severityColor = '#E67E22';
            if (item.severity === 'High') severityColor = '#C0392B';

            return (
              <View key={item.id || index} style={styles.rowCard}>
                <View style={styles.rowHeader}>
                  <Text style={styles.rowDisease}>{disease}</Text>
                  <View style={[styles.severityBadge, { borderColor: severityColor }]}>
                    <Text style={[styles.severityText, { color: severityColor }]}>{item.severity}</Text>
                  </View>
                </View>
                <View style={styles.rowMeta}>
                  <Text style={styles.rowMetaText}>📍 {region}</Text>
                  <Text style={styles.rowMetaText}>🕒 {dateStr}</Text>
                </View>
                {item.symptoms && item.symptoms.length > 0 && (
                  <Text style={styles.rowSymptoms} numberOfLines={1}>
                    Symptoms: {item.symptoms.join(', ').replace(/_/g, ' ')}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F1' },
  header: {
    backgroundColor: '#0B2A1A',
    paddingHorizontal: 20, paddingVertical: 24,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  headerSubtitle: { marginTop: 6, fontSize: 13, color: '#A8D5B5', fontWeight: '500' },
  toolbar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#E5E7EB',
  },
  filterGroup: { flexDirection: 'row', gap: 8 },
  filterBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  filterBtnActive: { backgroundColor: '#E5E7EB' },
  filterText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  filterTextActive: { color: '#111827' },
  exportGroup: { flexDirection: 'row', gap: 8 },
  exportBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6,
    borderWidth: 1, borderColor: '#D1D5DB', backgroundColor: '#fff',
  },
  exportBtnPdf: { backgroundColor: '#C0392B', borderColor: '#922B21' },
  exportBtnText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  listContainer: { padding: 16 },
  rowCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  rowDisease: { fontSize: 16, fontWeight: '700', color: '#111827' },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1 },
  severityText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  rowMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rowMetaText: { fontSize: 12, color: '#4B5563', fontWeight: '500' },
  rowSymptoms: { fontSize: 12, color: '#9CA3AF', fontStyle: 'italic' }
});

export default ReportsScreen;
