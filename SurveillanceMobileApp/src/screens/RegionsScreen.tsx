import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  SafeAreaView
} from 'react-native';
import apiClient from '../api/client';

interface RegionData {
  region: string;
  count: number;
}

interface AlertData {
  region: string;
  level: string;
  disease: string;
}

interface TopDiseaseData {
  [region: string]: { disease: string; count: number };
}

const RegionsScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [trends, setTrends] = useState<any>(null);
  const [topDiseases, setTopDiseases] = useState<TopDiseaseData>({});
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getDashboardData();
      setTrends(data);

      // In a real scenario we'd get this from backend.
      // Since trends API may not provide top disease per region out of the box,
      // we'll mock it based on the global diseases for now, or use empty.
      const mockTopDiseases: TopDiseaseData = {};
      data.regionalChart?.forEach((r: RegionData) => {
        const topChartDisease = data.diseaseChart && data.diseaseChart.length > 0 ? data.diseaseChart[Math.floor(Math.random() * Math.min(3, data.diseaseChart.length))] : null;
        mockTopDiseases[r.region] = {
          disease: topChartDisease ? topChartDisease.disease : 'Unknown',
          count: Math.floor(r.count * 0.4) || 0
        };
      });
      setTopDiseases(mockTopDiseases);

    } catch (e) {
      console.log('Error fetching data for regions', e);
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

  const regionsList: RegionData[] = trends?.regionalChart || [
    { region: 'Northern', count: 0 },
    { region: 'Southern', count: 0 },
    { region: 'Eastern', count: 0 },
    { region: 'Western', count: 0 },
    { region: 'Central', count: 0 },
  ];

  const maxCount = Math.max(...regionsList.map(r => r.count), 1);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2ECC71" />}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Regional Mapping</Text>
          <Text style={styles.headerSubtitle}>Surveillance Zones Overview</Text>
        </View>

        {loading && !trends ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2ECC71" />
          </View>
        ) : (
          <View style={styles.content}>
            {regionsList.map((region, idx) => {
              const alert = trends?.alerts?.find((a: AlertData) => a.region === region.region);
              const badgeLevel = alert?.level || 'NORMAL';
              const topDis = topDiseases[region.region];
              
              let badgeColor = '#16A34A';
              let badgeBg = '#DCFCE7';
              let badgeBorder = '#BBF7D0';

              if (badgeLevel === 'CRITICAL') {
                badgeColor = '#C0392B';
                badgeBg = '#FEF2F2';
                badgeBorder = '#FCA5A5';
              } else if (badgeLevel === 'WARNING') {
                badgeColor = '#E67E22';
                badgeBg = '#FFFBEB';
                badgeBorder = '#FCD34D';
              }

              const fillPercentage = `${(region.count / maxCount) * 100}%`;

              return (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.8}
                  onPress={() => setSelectedRegion(region.region)}
                  style={[styles.card, { borderColor: badgeBorder }]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.regionName}>{region.region}</Text>
                    <View style={[styles.alertBadge, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
                      <Text style={[styles.alertText, { color: badgeColor }]}>{badgeLevel}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{region.count}</Text>
                      <Text style={styles.statLabel}>Total Cases</Text>
                    </View>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{topDis?.disease || 'N/A'}</Text>
                      <Text style={styles.statLabel}>Top Disease</Text>
                    </View>
                  </View>

                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: fillPercentage as any, backgroundColor: badgeColor }]} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Detail Modal */}
      <Modal
        visible={!!selectedRegion}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedRegion(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalDragHandle} />
            
            <Text style={styles.modalTitle}>{selectedRegion} Details</Text>
            
            {(() => {
              const regionData = regionsList.find(r => r.region === selectedRegion);
              const alert = trends?.alerts?.find((a: AlertData) => a.region === selectedRegion);
              const topDis = topDiseases[selectedRegion || ''];

              return (
                <View style={{ marginTop: 20 }}>
                  <Text style={styles.modalText}>Total Cases: <Text style={styles.bold}>{regionData?.count || 0}</Text></Text>
                  <Text style={styles.modalText}>Primary Concern: <Text style={styles.bold}>{topDis?.disease || 'N/A'} ({topDis?.count || 0} cases)</Text></Text>
                  
                  {alert && (
                    <View style={[styles.modalAlertBox, alert.level === 'CRITICAL' ? styles.alertCrit : styles.alertWarn]}>
                      <Text style={styles.modalAlertTitle}>{alert.level} ALERT: {alert.disease}</Text>
                      <Text style={styles.modalAlertMsg}>{alert.message || 'Elevated case load detected in this region.'}</Text>
                    </View>
                  )}
                  
                  {!alert && (
                    <View style={styles.modalSafeBox}>
                      <Text style={styles.modalSafeText}>✅ Region is operating within normal parameters.</Text>
                    </View>
                  )}
                </View>
              );
            })()}

            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedRegion(null)}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F1' },
  header: {
    backgroundColor: '#0B2A1A',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: '#A8D5B5', fontWeight: '500' },
  loadingContainer: { padding: 40, alignItems: 'center' },
  content: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  regionName: { fontSize: 18, fontWeight: '800', color: '#1A1A2E' },
  alertBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  alertText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statBox: { flex: 1 },
  statValue: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 4, fontWeight: '600', textTransform: 'uppercase' },
  progressTrack: { height: 6, backgroundColor: '#F3F4F6', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, minHeight: 300 },
  modalDragHandle: { width: 40, height: 4, backgroundColor: '#E5E7EB', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: '#1A1A2E' },
  modalText: { fontSize: 15, color: '#4B5563', marginBottom: 8 },
  bold: { fontWeight: '700', color: '#1A1A2E' },
  modalAlertBox: { marginTop: 20, padding: 16, borderRadius: 12, borderWidth: 1 },
  alertCrit: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  alertWarn: { backgroundColor: '#FFFBEB', borderColor: '#FCD34D' },
  modalAlertTitle: { fontSize: 14, fontWeight: '800', marginBottom: 6 },
  modalAlertMsg: { fontSize: 14, color: '#374151', lineHeight: 20 },
  modalSafeBox: { marginTop: 20, padding: 16, backgroundColor: '#F0FDF4', borderRadius: 12, borderWidth: 1, borderColor: '#BBF7D0' },
  modalSafeText: { fontSize: 14, fontWeight: '600', color: '#16A34A' },
  closeBtn: { marginTop: 32, backgroundColor: '#0B2A1A', padding: 16, borderRadius: 12, alignItems: 'center' },
  closeBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default RegionsScreen;
