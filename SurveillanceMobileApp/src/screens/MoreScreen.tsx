import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

const C = {
  bg: '#0B2A1A',
  card: 'rgba(255,255,255,0.05)',
  border: 'rgba(46,204,113,0.15)',
  green: '#2ECC71',
  text: '#fff',
  muted: '#A8D5B5',
  dimmed: 'rgba(168,213,181,0.5)',
};

interface MoreScreenProps {
  navigation: any;
  userRole?: string;
  adminPasscode?: string;
}

const MoreScreen: React.FC<MoreScreenProps> = ({ navigation, userRole, adminPasscode }) => {
  const isAdmin = userRole === 'admin';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>More Options</Text>
        {isAdmin && (
          <View style={styles.adminBadge}>
            <Text style={styles.adminBadgeText}>🔐 ADMIN</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('Model')}
        >
          <Text style={styles.cardIcon}>🤖</Text>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>ML Model</Text>
            <Text style={styles.cardSubtitle}>View bundled offline heuristics and accuracy</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={styles.cardIcon}>⚙️</Text>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Settings</Text>
            <Text style={styles.cardSubtitle}>Configure server endpoints and sync data</Text>
          </View>
        </TouchableOpacity>

        {isAdmin && (
          <TouchableOpacity
            style={[styles.card, styles.adminCard]}
            onPress={() => navigation.navigate('AdminPanel', { adminPasscode })}
          >
            <Text style={styles.cardIcon}>🔐</Text>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: C.green }]}>Admin Panel</Text>
              <Text style={styles.cardSubtitle}>Manage users, cases, and system passcodes</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: 'rgba(46,204,113,0.05)',
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  adminBadge: {
    backgroundColor: 'rgba(46,204,113,0.15)',
    borderWidth: 1, borderColor: 'rgba(46,204,113,0.3)',
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4,
  },
  adminBadgeText: { color: C.green, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  content: { padding: 16, gap: 12 },
  card: {
    backgroundColor: C.card,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  adminCard: {
    borderColor: 'rgba(46,204,113,0.3)',
    backgroundColor: 'rgba(46,204,113,0.04)',
  },
  cardIcon: { fontSize: 28 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: C.muted },
});

export default MoreScreen;
