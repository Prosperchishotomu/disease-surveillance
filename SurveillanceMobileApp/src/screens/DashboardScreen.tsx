import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import apiClient from '../api/client';
import { SafeAreaView } from 'react-native-safe-area-context';

const screenWidth = Dimensions.get('window').width;

const DashboardScreen: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [syncCount, setSyncCount] = useState(0);
  const [isOnline, setIsOnline] = useState(false);

  const fetchTrends = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getDashboardData();
      const localCases = await apiClient.getCases();
      
      setTrends(data);
      setSyncCount(localCases.length);
      setIsOnline(apiClient.isOnlineMode());
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch trends:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrends();
    setRefreshing(false);
  };

  const handleManualSync = async () => {
    if (syncCount === 0) return;
    setLoading(true);
    const result = await apiClient.manualSync();
    if (result.success) {
      await fetchTrends();
    }
    setLoading(false);
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  const getAlertColor = (level: string) => {
    if (level === 'CRITICAL') return '#C0392B'; // deep red
    if (level === 'WARNING') return '#E67E22'; // amber
    return '#2ECC71'; // green
  };

  const timelineData = trends?.dailyTimeline || [];
  const lineChartData = {
    labels: timelineData.map((d: any) => new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' })) || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        data: timelineData.length > 0 ? timelineData.map((d: any) => d.count || 0) : [0,0,0,0,0,0,0],
        color: (opacity = 1) => `rgba(46, 204, 113, ${opacity})`, // #2ECC71
        strokeWidth: 4,
      },
    ],
  };

  const diseaseData = trends?.diseaseChart || [];
  const colors = ['#C0392B', '#E67E22', '#2ECC71', '#F1C40F', '#8E44AD'];
  const pieChartData = diseaseData.map((d: any, idx: number) => ({
    name: d.disease,
    population: d.count || 0,
    color: colors[idx % colors.length],
    legendFontColor: '#A8D5B5',
    legendFontSize: 12,
  }));

  const regionData = trends?.regionalChart || [];
  const barChartData = {
    labels: regionData.slice(0, 4).map((d: any) => d.region.substring(0, 4)) || ['Nort', 'Sout', 'East', 'West'],
    datasets: [
      {
        data: regionData.slice(0, 4).length > 0 ? regionData.slice(0, 4).map((d: any) => d.count || 0) : [0,0,0,0],
      },
    ],
  };

  const chartConfig = {
    backgroundGradientFrom: '#0B2A1A',
    backgroundGradientTo: '#0B2A1A',
    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.6,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForLabels: {
      fontSize: 10,
      fontWeight: '600',
    },
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Overview</Text>
          <Text style={styles.headerSubtitle}>
            Updated {formatTime(lastUpdated)}
          </Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshIcon}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* Sync Status Banner */}
      <TouchableOpacity 
        style={[styles.syncBanner, isOnline ? styles.syncBannerOnline : styles.syncBannerOffline]}
        onPress={handleManualSync}
        activeOpacity={0.8}
      >
        <View style={styles.syncBannerLeft}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? '#2ECC71' : '#E67E22' }]} />
          <Text style={styles.syncBannerText}>
            {isOnline ? 'Online • Connected' : 'Offline Mode Active'}
          </Text>
        </View>
        <Text style={styles.syncPendingText}>
          {syncCount > 0 ? `${syncCount} cases pending sync` : 'All synced'}
        </Text>
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2ECC71" />}
      >
        {loading && !trends ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2ECC71" />
            <Text style={styles.loadingText}>Syncing metrics...</Text>
          </View>
        ) : trends ? (
          <>
            <View style={styles.alertSection}>
              {trends.alerts && trends.alerts.length > 0 ? (
                trends.alerts.map((alert: any, idx: number) => (
                  <View
                    key={idx}
                    style={[styles.alertBanner, { borderLeftColor: getAlertColor(alert.level) }]}
                  >
                    <Text style={[styles.alertBannerIcon, { color: getAlertColor(alert.level) }]}>
                      {alert.level === 'CRITICAL' ? '⚠️' : 'ℹ️'}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.alertBannerTitle}>
                        {alert.level}: {alert.caseCount || alert.count} {alert.disease} cases
                      </Text>
                      <Text style={styles.alertBannerRegion}>
                        {alert.clinicName || alert.region} • Last {alert.windowDays || 21} days
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <View style={[styles.alertBanner, { borderLeftColor: '#2ECC71' }]}>
                  <Text style={styles.alertBannerIcon}>✅</Text>
                  <Text style={styles.alertBannerTitle}>All sectors reporting nominal baselines</Text>
                </View>
              )}
            </View>

            <View style={styles.kpiSection}>
              {[
                { label: 'Total Logs', value: trends.summary?.totalReports ?? 0 },
                { label: 'Active Alerts', value: trends.summary?.activeAlerts ?? 0 },
                {
                  label: 'Cases (7d)',
                  value: trends.diseaseChart?.reduce((sum: number, d: any) => sum + d.count, 0) ?? 0,
                },
                { label: 'Sectors', value: trends.regionalChart?.length ?? 0 },
              ].map((kpi, idx) => (
                <View key={idx} style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>{kpi.label}</Text>
                  <Text style={styles.kpiValue}>{kpi.value}</Text>
                </View>
              ))}
            </View>

            {timelineData.length > 0 && (
              <View style={styles.chartCard}>
                <Text style={styles.sectionTitle}>7-Day Reporting Timeline</Text>
                <LineChart
                  data={lineChartData}
                  width={screenWidth - 40}
                  height={220}
                  chartConfig={chartConfig}
                  bezier
                  style={styles.chartStyle}
                />
              </View>
            )}

            {diseaseData.length > 0 && (
              <View style={styles.chartCard}>
                <Text style={styles.sectionTitle}>Pathology Distribution</Text>
                <PieChart
                  data={pieChartData}
                  width={screenWidth - 40}
                  height={200}
                  chartConfig={chartConfig}
                  accessor={"population"}
                  backgroundColor={"transparent"}
                  paddingLeft={"15"}
                  center={[10, 0]}
                  absolute
                />
              </View>
            )}

            {regionData.length > 0 && (
              <View style={styles.chartCard}>
                <Text style={styles.sectionTitle}>Regional Load (Top Sectors)</Text>
                <BarChart
                  data={barChartData}
                  width={screenWidth - 40}
                  height={220}
                  yAxisLabel=""
                  yAxisSuffix=""
                  chartConfig={{
                    ...chartConfig,
                    color: (opacity = 1) => `rgba(46, 204, 113, ${opacity})`,
                  }}
                  verticalLabelRotation={0}
                  style={styles.chartStyle}
                />
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F1' },
  header: {
    backgroundColor: '#0B2A1A',
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    zIndex: 10,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#ffffff', letterSpacing: -0.5 },
  headerSubtitle: { marginTop: 4, fontSize: 13, color: '#A8D5B5', fontWeight: '500' },
  refreshButton: { padding: 10, backgroundColor: '#1A3C2A', borderRadius: 12 },
  refreshIcon: { fontSize: 18, color: '#2ECC71', fontWeight: '800' },
  
  syncBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  syncBannerOnline: { backgroundColor: '#16A34A20' },
  syncBannerOffline: { backgroundColor: '#E67E2220' },
  syncBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  syncBannerText: { fontSize: 12, fontWeight: '700', color: '#0B2A1A' },
  syncPendingText: { fontSize: 12, color: '#4B5563', fontWeight: '600' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  loadingText: { marginTop: 16, color: '#A8D5B5', fontSize: 14, fontWeight: '600' },
  
  alertSection: { paddingHorizontal: 16, paddingVertical: 16, gap: 12 },
  alertBanner: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 16,
    borderRadius: 12, backgroundColor: '#ffffff',
    borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  alertBannerIcon: { fontSize: 20, marginRight: 16 },
  alertBannerTitle: { color: '#0B2A1A', fontWeight: '700', fontSize: 14 },
  alertBannerRegion: { color: '#4B5563', fontSize: 12, marginTop: 4, fontWeight: '500' },
  
  kpiSection: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingBottom: 8, gap: 8,
  },
  kpiCard: {
    width: '48%', backgroundColor: '#0B2A1A',
    padding: 16, borderRadius: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 2,
  },
  kpiLabel: { fontSize: 10, fontWeight: '800', color: '#A8D5B5', textTransform: 'uppercase', letterSpacing: 1 },
  kpiValue: { fontSize: 28, fontWeight: '800', color: '#ffffff', marginTop: 8 },
  
  chartCard: {
    marginHorizontal: 16, marginVertical: 10,
    backgroundColor: '#0B2A1A', borderRadius: 16, padding: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 3,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#ffffff', marginBottom: 16, letterSpacing: 0.5 },
  chartStyle: { marginVertical: 8, borderRadius: 16, alignSelf: 'center' },
});

export default DashboardScreen;
