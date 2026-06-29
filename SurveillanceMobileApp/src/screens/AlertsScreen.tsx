import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import apiClient from '../api/client';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const LEVEL_CONFIG: Record<string, { bg: string; border: string; label: string; icon: string }> = {
  CRITICAL: { bg: '#FEF2F2', border: '#C0392B', label: 'CRITICAL OUTBREAK', icon: '⚠️' },
  WARNING: { bg: '#FFFBEB', border: '#E67E22', label: 'WARNING ALERT', icon: 'ℹ️' },
};

interface AlertItem {
  id?: string;
  level: 'CRITICAL' | 'WARNING';
  disease: string;
  region?: string;
  clinicName?: string;
  caseCount?: number;
  count?: number;
  windowDays?: number;
  action?: string;
  recommendedAction?: string;
  dominantSymptoms?: string[];
  lastCase?: string;
}

const AlertCard: React.FC<{ alert: AlertItem }> = ({ alert }) => {
  const [expanded, setExpanded] = useState(false);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const cfg = LEVEL_CONFIG[alert.level] || LEVEL_CONFIG.WARNING;
  const [acked, setAcked] = useState(false);

  useEffect(() => {
    if (alert.level === 'CRITICAL') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: false }),
          Animated.timing(pulseAnim, { toValue: 0, duration: 750, useNativeDriver: false }),
        ])
      ).start();
    }
  }, []);

  const borderColor = alert.level === 'CRITICAL'
    ? pulseAnim.interpolate({ inputRange: [0, 1], outputRange: ['#C0392B', '#E74C3C'] })
    : cfg.border;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(e => !e);
  };

  return (
    <Animated.View style={[styles.card, { borderLeftColor: borderColor, opacity: acked ? 0.55 : 1 }]}>
      <TouchableOpacity onPress={toggle} activeOpacity={0.85}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardIcon}>{cfg.icon}</Text>
            <Text style={[styles.cardLevel, { color: cfg.border }]}>{cfg.label}</Text>
          </View>
          <TouchableOpacity
            onPress={() => setAcked(a => !a)}
            style={[styles.ackBtn, acked && styles.ackBtnDone]}
          >
            <Text style={[styles.ackBtnText, acked && { color: '#16a34a' }]}>
              {acked ? '✓ Ack\'d' : '✓ Ack'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.metaGrid}>
          {[
            ['Disease', alert.disease],
            ['Region', alert.region || alert.clinicName || '—'],
            ['Cases', `${alert.caseCount ?? alert.count ?? 0} in past ${alert.windowDays ?? 21} days`],
          ].map(([label, val]) => (
            <View key={label} style={styles.metaItem}>
              <Text style={styles.metaLabel}>{label}</Text>
              <Text style={styles.metaValue}>{val}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.expandHint, { color: cfg.border }]}>
          {expanded ? '▲ Hide details' : '▼ Show recommended action'}
        </Text>
      </TouchableOpacity>

      {expanded && (
        <View style={[styles.expandedBody, { backgroundColor: cfg.bg, borderTopColor: '#E5E7EB' }]}>
          <Text style={styles.expandLabel}>RECOMMENDED ACTION</Text>
          <Text style={styles.expandText}>
            {alert.action || alert.recommendedAction || 'Deploy diagnostic resources. Notify the District Medical Officer.'}
          </Text>
          {alert.dominantSymptoms && alert.dominantSymptoms.length > 0 && (
            <>
              <Text style={[styles.expandLabel, { marginTop: 12 }]}>DOMINANT SYMPTOMS</Text>
              <View style={styles.tagRow}>
                {alert.dominantSymptoms.map(s => (
                  <View key={s} style={styles.tag}>
                    <Text style={styles.tagText}>{s.replace(/_/g, ' ')}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      )}
    </Animated.View>
  );
};

const AlertsScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.getDashboardData();
      setAlerts(data.alerts || []);
    } catch {
      setError('Could not load alerts. Pull to retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAlerts(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  };

  const criticals = alerts.filter(a => a.level === 'CRITICAL');
  const warnings = alerts.filter(a => a.level === 'WARNING');

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2ECC71" />}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Outbreak Alerts</Text>
        <Text style={styles.headerSubtitle}>
          {alerts.length > 0
            ? `${alerts.length} active — ${criticals.length} CRITICAL, ${warnings.length} WARNING`
            : 'Pull to refresh latest status'}
        </Text>
      </View>

      {loading && !alerts.length ? (
        <View style={styles.centred}>
          <ActivityIndicator size="large" color="#2ECC71" />
          <Text style={styles.loadingText}>Loading alerts...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity onPress={loadAlerts} style={styles.retryBtn}>
            <Text style={styles.retryBtnText}>RETRY</Text>
          </TouchableOpacity>
        </View>
      ) : alerts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>✅</Text>
          <Text style={styles.emptyTitle}>All clear this week.</Text>
          <Text style={styles.emptySubtitle}>All monitored regions are within normal ranges.</Text>
        </View>
      ) : (
        <View style={styles.content}>
          {criticals.length > 0 && (
            <>
              <Text style={[styles.sectionHeader, { color: '#C0392B' }]}>
                🔴 CRITICAL OUTBREAKS ({criticals.length})
              </Text>
              {criticals.map((a, i) => <AlertCard key={a.id ?? i} alert={a} />)}
            </>
          )}
          {warnings.length > 0 && (
            <>
              <Text style={[styles.sectionHeader, { color: '#E67E22', marginTop: 12 }]}>
                🟠 WARNING ALERTS ({warnings.length})
              </Text>
              {warnings.map((a, i) => <AlertCard key={a.id ?? i} alert={a} />)}
            </>
          )}
        </View>
      )}
      <View style={{ height: 48 }} />
    </ScrollView>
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
  centred: { padding: 60, alignItems: 'center' },
  loadingText: { marginTop: 14, color: '#6B7280', fontSize: 14 },
  errorBox: { margin: 20, padding: 20, backgroundColor: '#FEF2F2', borderRadius: 12, alignItems: 'center' },
  errorText: { color: '#C0392B', fontWeight: '600', marginBottom: 14, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 24, paddingVertical: 10, backgroundColor: '#C0392B', borderRadius: 8 },
  retryBtnText: { color: '#fff', fontWeight: '800', letterSpacing: 1 },
  emptyBox: { margin: 24, padding: 40, backgroundColor: '#F0FDF4', borderRadius: 16, alignItems: 'center' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1E8449', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  content: { padding: 16 },
  sectionHeader: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5, marginBottom: 12 },
  card: {
    backgroundColor: '#fff', borderRadius: 12, borderLeftWidth: 5,
    marginBottom: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: 16, paddingBottom: 12,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cardIcon: { fontSize: 18 },
  cardLevel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, textTransform: 'uppercase' },
  ackBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  ackBtnDone: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  ackBtnText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  metaGrid: { paddingHorizontal: 16, paddingBottom: 12, gap: 6 },
  metaItem: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  metaLabel: { fontSize: 11, color: '#6B7280', fontWeight: '600', textTransform: 'uppercase', width: 60 },
  metaValue: { fontSize: 13, color: '#1A1A2E', fontWeight: '600', flex: 1 },
  expandHint: { fontSize: 12, fontWeight: '700', paddingHorizontal: 16, paddingBottom: 14, letterSpacing: 0.5 },
  expandedBody: { padding: 16, borderTopWidth: 1 },
  expandLabel: { fontSize: 10, fontWeight: '800', color: '#6B7280', letterSpacing: 1, marginBottom: 8 },
  expandText: { fontSize: 13, color: '#1A1A2E', lineHeight: 20 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  tagText: { fontSize: 12, color: '#374151', fontWeight: '500' },
});

export default AlertsScreen;
