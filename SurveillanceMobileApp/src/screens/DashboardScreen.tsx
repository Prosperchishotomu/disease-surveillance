import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
} from 'react-native';
import apiClient from '../api/client';

const DashboardScreen: React.FC = () => {
  const [refreshing, setRefreshing] = useState(false);
  const [trends, setTrends] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [pollCountdown, setPollCountdown] = useState(60);

  // Fetch trends data from API
  const fetchTrends = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/trends?days=7');
      setTrends(response.data);
      setLastUpdated(new Date());
      setPollCountdown(60);
    } catch (error) {
      console.error('Failed to fetch trends:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  // Real-time polling every 60 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetchTrends();
    }, 60000);

    return () => clearInterval(pollInterval);
  }, []);

  // Countdown timer for next refresh
  useEffect(() => {
    const countdown = setInterval(() => {
      setPollCountdown((prev) => (prev > 1 ? prev - 1 : 60));
    }, 1000);

    return () => clearInterval(countdown);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrends();
    setRefreshing(false);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const getAlertColor = (level: string) => {
    if (level === 'CRITICAL') return '#C0392B';
    if (level === 'WARNING') return '#E67E22';
    return '#1E8449';
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Surveillance Overview</Text>
          <Text style={styles.headerSubtitle}>
            Last updated: {formatTime(lastUpdated)} (next in {pollCountdown}s)
          </Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshIcon}>R</Text>
        </TouchableOpacity>
      </View>

      {loading && !trends ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2ECC71" />
          <Text style={styles.loadingText}>Loading surveillance data...</Text>
        </View>
      ) : trends ? (
        <>
          {/* Alert Banners */}
          <View style={styles.alertSection}>
            {trends.alerts && trends.alerts.length > 0 ? (
              trends.alerts.map((alert: any, idx: number) => (
                <View
                  key={idx}
                  style={[styles.alertBanner, { backgroundColor: getAlertColor(alert.level) }]}
                >
                  <Text style={styles.alertBannerIcon}>
                    {alert.level === 'CRITICAL' ? '!' : 'i'}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.alertBannerTitle}>
                      {alert.level}: {alert.caseCount || alert.count} related {alert.disease}{' '}
                      reports
                    </Text>
                    <Text style={styles.alertBannerRegion}>
                      {alert.clinicName || alert.region} in {alert.windowDays || 21} days
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={[styles.alertBanner, { backgroundColor: '#1E8449' }]}>
                <Text style={styles.alertBannerIcon}>OK</Text>
                <Text style={styles.alertBannerTitle}>No active outbreaks detected</Text>
              </View>
            )}
          </View>

          {/* KPI Cards */}
          <View style={styles.kpiSection}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Total Reports</Text>
              <Text style={styles.kpiValue}>{trends.summary.totalReports}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Active Alerts</Text>
              <Text style={styles.kpiValue}>{trends.summary.activeAlerts}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>High-Sev (7d)</Text>
              <Text style={styles.kpiValue}>
                {trends.diseaseChart.reduce((sum: number, d: any) => sum + d.count, 0)}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Regions</Text>
              <Text style={styles.kpiValue}>{trends.regionalChart.length}</Text>
            </View>
          </View>

          {/* Disease Distribution */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Disease Distribution (All-time)</Text>
            {trends.diseaseChart.map((disease: any, idx: number) => {
              const maxCount = Math.max(...trends.diseaseChart.map((d: any) => d.count));
              const percentage = (disease.count / maxCount) * 100;
              const colors: any = {
                Malaria: '#E74C3C',
                Typhoid: '#E67E22',
                Pneumonia: '#3498DB',
                Diarrhoea: '#2ECC71',
                Flu: '#9B59B6',
              };
              const barColor = colors[disease.disease] || '#95A5A6';

              return (
                <View key={idx} style={styles.diseaseBar}>
                  <Text style={styles.diseaseLabel}>{disease.disease}</Text>
                  <View style={styles.barContainer}>
                    <Animated.View
                      style={[
                        styles.bar,
                        {
                          width: `${percentage}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.barCount}>{disease.count}</Text>
                </View>
              );
            })}
          </View>

          {/* Daily Timeline */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Daily Reporting (7-day)</Text>
            <View style={styles.timelineChart}>
              {trends.dailyTimeline.map((day: any, idx: number) => {
                const maxDaily = Math.max(...trends.dailyTimeline.map((d: any) => d.count));
                const height = ((day.count || 0) / maxDaily) * 80;
                return (
                  <View key={idx} style={styles.timelineBar}>
                    <View style={[styles.timelineBarFill, { height: height > 5 ? height : 5 }]} />
                    <Text style={styles.timelineLabel}>
                      {new Date(day.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                      })}
                    </Text>
                    <Text style={styles.timelineCount}>{day.count}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Regional Load */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Regional Case Load (All-time)</Text>
            {trends.regionalChart.map((region: any, idx: number) => {
              const maxRegional = Math.max(...trends.regionalChart.map((r: any) => r.count));
              const percentage = (region.count / maxRegional) * 100;
              const hasAlert = trends.alerts.some((a: any) => a.region === region.region);
              const alertColor = hasAlert ? '#C0392B' : '#1E8449';

              return (
                <View key={idx} style={styles.regionalBar}>
                  <Text style={styles.regionalLabel}>{region.region}</Text>
                  <View style={styles.barContainer}>
                    <Animated.View
                      style={[
                        styles.bar,
                        {
                          width: `${percentage}%`,
                          backgroundColor: alertColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.regionalCount}>
                    {region.count}
                    {hasAlert ? ' !' : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      ) : (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Failed to load data</Text>
          <TouchableOpacity onPress={onRefresh} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4F1',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  refreshButton: {
    padding: 8,
    backgroundColor: '#2ECC71',
    borderRadius: 8,
  },
  refreshIcon: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
  alertSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: 'rgba(255,255,255,0.3)',
  },
  alertBannerIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  alertBannerTitle: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  alertBannerRegion: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 4,
  },
  kpiSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    borderTopWidth: 3,
    borderTopColor: '#2ECC71',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A6B38',
    marginTop: 8,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    marginVertical: 8,
    borderRadius: 8,
    marginHorizontal: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  diseaseBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  diseaseLabel: {
    width: 90,
    fontSize: 13,
    fontWeight: '500',
    color: '#1A1A2E',
  },
  barContainer: {
    flex: 1,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 4,
  },
  barCount: {
    width: 30,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  timelineChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 120,
    marginVertical: 12,
  },
  timelineBar: {
    alignItems: 'center',
    flex: 1,
  },
  timelineBarFill: {
    width: 24,
    backgroundColor: '#2ECC71',
    borderRadius: 4,
    marginBottom: 8,
  },
  timelineLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  timelineCount: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  regionalBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  regionalLabel: {
    width: 110,
    fontSize: 13,
    fontWeight: '500',
    color: '#1A1A2E',
  },
  regionalCount: {
    width: 40,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  errorText: {
    fontSize: 16,
    color: '#E74C3C',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#2ECC71',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default DashboardScreen;
