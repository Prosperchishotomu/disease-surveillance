import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, RefreshControl, TextInput, Modal,
  SafeAreaView, Switch,
} from 'react-native';
import { getApiBaseUrl } from '../api/client';

const C = {
  bg: '#0B2A1A',
  card: 'rgba(255,255,255,0.05)',
  border: 'rgba(46,204,113,0.15)',
  green: '#2ECC71',
  red: '#E74C3C',
  orange: '#E67E22',
  text: '#fff',
  muted: '#A8D5B5',
  dimmed: 'rgba(168,213,181,0.5)',
};

// ─── API Helpers ─────────────────────────────────────────────────────────────
const api = async (path: string, opts: RequestInit = {}) => {
  const base = await getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });
  return res.json();
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface User {
  id: string;
  name: string;
  facility: string;
  district: string;
  role: string;
  isActive: boolean;
  totalCases: number;
  lastActivity: string | null;
}

interface Case {
  id: string;
  disease: string;
  severity: string;
  region: string;
  timestamp: string;
  clinicName?: string;
}

type TabName = 'users' | 'cases' | 'passcode';

// ─── Component ────────────────────────────────────────────────────────────────
interface Props {
  adminPasscode: string;
  navigation?: any;
}

const AdminPanelScreen: React.FC<Props> = ({ adminPasscode, navigation }) => {
  const [tab, setTab] = useState<TabName>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Passcode reset state
  const [resetTarget, setResetTarget] = useState<'chw' | 'admin'>('chw');
  const [newPasscode, setNewPasscode] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  // Register new user modal
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [regName, setRegName] = useState('');
  const [regFacility, setRegFacility] = useState('');
  const [regDistrict, setRegDistrict] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await api('/users');
      if (data.success) setUsers(data.data || []);
    } catch (e) {
      console.error('Load users error:', e);
    }
  }, []);

  const loadCases = useCallback(async () => {
    try {
      const data = await api('/cases?limit=50&sortOrder=desc');
      if (data.success) setCases(data.data || []);
    } catch (e) {
      console.error('Load cases error:', e);
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadUsers(), loadCases()]);
    setRefreshing(false);
  }, [loadUsers, loadCases]);

  useEffect(() => { refresh(); }, [refresh]);

  // ── Delete user ──
  const deleteUser = (user: User) => {
    Alert.alert(
      'Delete User',
      `Remove ${user.name} from the system? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              const data = await api(`/users/${user.id}`, { method: 'DELETE' });
              if (data.success) {
                setUsers(prev => prev.filter(u => u.id !== user.id));
                Alert.alert('✓ Deleted', `${user.name} has been removed.`);
              } else {
                Alert.alert('Error', data.error || 'Failed to delete user');
              }
            } catch (e) {
              Alert.alert('Error', 'Network error while deleting user');
            }
          }
        }
      ]
    );
  };

  // ── Toggle active ──
  const toggleActive = async (user: User) => {
    try {
      const data = await api(`/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: !u.isActive } : u));
      }
    } catch (e) {
      Alert.alert('Error', 'Could not update user status');
    }
  };

  // ── Delete case ──
  const deleteCase = (c: Case) => {
    Alert.alert(
      'Delete Case',
      `Delete case for "${c.disease}" from ${c.region}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              const data = await api(`/cases/${c.id}`, { method: 'DELETE' });
              if (data.success) {
                setCases(prev => prev.filter(x => x.id !== c.id));
                Alert.alert('✓ Deleted', 'Case record removed.');
              } else {
                Alert.alert('Error', data.error || 'Failed to delete case');
              }
            } catch (e) {
              Alert.alert('Error', 'Network error while deleting case');
            }
          }
        }
      ]
    );
  };

  // ── Reset passcode ──
  const handleResetPasscode = async () => {
    if (!newPasscode || newPasscode.length < 4) {
      setResetMsg('Passcode must be at least 4 characters');
      return;
    }
    setResetLoading(true);
    setResetMsg(null);
    try {
      const data = await api('/auth/reset-passcode', {
        method: 'POST',
        body: JSON.stringify({ adminPasscode, target: resetTarget, newPasscode }),
      });
      if (data.success) {
        setResetMsg(`✓ ${data.message}`);
        setNewPasscode('');
      } else {
        setResetMsg('✗ ' + (data.message || 'Failed'));
      }
    } catch (e) {
      setResetMsg('✗ Network error');
    } finally {
      setResetLoading(false);
    }
  };

  // ── Register CHW ──
  const handleRegister = async () => {
    if (!regName || !regFacility || !regDistrict) {
      Alert.alert('Validation', 'All fields are required');
      return;
    }
    setRegLoading(true);
    try {
      const data = await api('/users/register', {
        method: 'POST',
        body: JSON.stringify({ name: regName, facility: regFacility, district: regDistrict, passcode: '2026' }),
      });
      if (data.success) {
        Alert.alert('✓ Registered', `${regName} added. Default passcode: 2026`);
        setRegName(''); setRegFacility(''); setRegDistrict('');
        setShowRegisterModal(false);
        loadUsers();
      } else {
        Alert.alert('Error', data.error || 'Registration failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Network error');
    } finally {
      setRegLoading(false);
    }
  };

  const severityColor = (sev: string) => {
    if (sev === 'High') return C.red;
    if (sev === 'Medium') return C.orange;
    return C.green;
  };

  // ─── Render tabs ─────────────────────────────────────────────────────────
  const renderUsers = () => (
    <View>
      <TouchableOpacity style={styles.addBtn} onPress={() => setShowRegisterModal(true)}>
        <Text style={styles.addBtnText}>+ Register New CHW</Text>
      </TouchableOpacity>
      {users.map(u => (
        <View key={u.id} style={styles.card}>
          <View style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{u.name}</Text>
              <Text style={styles.cardSub}>{u.role === 'admin' ? '🔐 Admin' : '🏥 CHW'} · {u.facility}</Text>
              <Text style={styles.cardSub}>{u.district}</Text>
              <Text style={[styles.badge, { backgroundColor: u.isActive ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.15)', color: u.isActive ? C.green : C.red }]}>
                {u.isActive ? 'Active' : 'Inactive'} · {u.totalCases} cases
              </Text>
            </View>
            <View style={styles.actions}>
              <Switch
                value={u.isActive}
                onValueChange={() => toggleActive(u)}
                trackColor={{ false: 'rgba(231,76,60,0.3)', true: 'rgba(46,204,113,0.3)' }}
                thumbColor={u.isActive ? C.green : C.red}
              />
              {u.id !== 'admin' && u.id !== 'chw-default' && (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteUser(u)}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ))}
    </View>
  );

  const renderCases = () => (
    <View>
      <Text style={styles.sectionNote}>Swipe or tap Delete to remove a case from surveillance records.</Text>
      {cases.map(c => (
        <View key={c.id} style={styles.card}>
          <View style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{c.disease}</Text>
              <Text style={styles.cardSub}>{c.clinicName || c.region}</Text>
              <Text style={styles.cardSub}>{new Date(c.timestamp).toLocaleString()}</Text>
              <Text style={[styles.badge, { backgroundColor: `${severityColor(c.severity)}22`, color: severityColor(c.severity) }]}>
                {c.severity} Severity
              </Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteCase(c)}>
              <Text style={styles.deleteBtnText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      {cases.length === 0 && <Text style={styles.empty}>No cases on record</Text>}
    </View>
  );

  const renderPasscode = () => (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Reset System Passcode</Text>
      <Text style={styles.cardSub} >Changes take effect immediately until server restart. Update .env for permanent changes.</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleBtn, resetTarget === 'chw' && styles.toggleBtnActive]}
          onPress={() => setResetTarget('chw')}
        >
          <Text style={[styles.toggleBtnText, resetTarget === 'chw' && { color: '#0B2A1A' }]}>CHW Passcode</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, resetTarget === 'admin' && styles.toggleBtnActive]}
          onPress={() => setResetTarget('admin')}
        >
          <Text style={[styles.toggleBtnText, resetTarget === 'admin' && { color: '#0B2A1A' }]}>Admin Passcode</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder={`New ${resetTarget === 'chw' ? 'CHW' : 'Admin'} passcode`}
        placeholderTextColor={C.dimmed}
        value={newPasscode}
        onChangeText={setNewPasscode}
        secureTextEntry
        keyboardType="default"
      />

      {resetMsg && (
        <Text style={[styles.resetMsg, { color: resetMsg.startsWith('✓') ? C.green : C.red }]}>{resetMsg}</Text>
      )}

      <TouchableOpacity style={styles.resetBtn} onPress={handleResetPasscode} disabled={resetLoading}>
        {resetLoading
          ? <ActivityIndicator color="#0B2A1A" />
          : <Text style={styles.resetBtnText}>Apply Reset</Text>
        }
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🔐 Admin Panel</Text>
        <Text style={styles.headerSub}>System Administrator</Text>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {(['users', 'cases', 'passcode'] as TabName[]).map(t => (
          <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabBtnActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'users' ? '👥 Users' : t === 'cases' ? '📋 Cases' : '🔑 Passcode'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.green} />}
      >
        {tab === 'users' && renderUsers()}
        {tab === 'cases' && renderCases()}
        {tab === 'passcode' && renderPasscode()}
      </ScrollView>

      {/* Register Modal */}
      <Modal visible={showRegisterModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Register New CHW</Text>
            <TextInput style={styles.input} placeholder="Full Name" placeholderTextColor={C.dimmed} value={regName} onChangeText={setRegName} />
            <TextInput style={styles.input} placeholder="Health Facility" placeholderTextColor={C.dimmed} value={regFacility} onChangeText={setRegFacility} />
            <TextInput style={styles.input} placeholder="District" placeholderTextColor={C.dimmed} value={regDistrict} onChangeText={setRegDistrict} />
            <Text style={{ color: C.muted, fontSize: 12, marginBottom: 12 }}>Default passcode will be: 2026</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity style={[styles.resetBtn, { flex: 1, backgroundColor: 'rgba(231,76,60,0.2)' }]} onPress={() => setShowRegisterModal(false)}>
                <Text style={[styles.resetBtnText, { color: C.red }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.resetBtn, { flex: 1 }]} onPress={handleRegister} disabled={regLoading}>
                {regLoading ? <ActivityIndicator color="#0B2A1A" /> : <Text style={styles.resetBtnText}>Register</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: 'rgba(46,204,113,0.08)',
    borderBottomWidth: 1, borderBottomColor: C.border,
    paddingHorizontal: 20, paddingVertical: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: C.text },
  headerSub: { fontSize: 12, color: C.muted, marginTop: 2, letterSpacing: 1 },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1, borderBottomColor: C.border,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: C.green },
  tabText: { color: C.muted, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: C.green },
  card: {
    backgroundColor: C.card,
    borderRadius: 12, borderWidth: 1, borderColor: C.border,
    padding: 16, marginBottom: 12,
  },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 4 },
  cardSub: { fontSize: 12, color: C.muted, marginBottom: 2 },
  badge: {
    fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 6, alignSelf: 'flex-start', marginTop: 6, overflow: 'hidden',
  },
  actions: { alignItems: 'center', gap: 8 },
  deleteBtn: {
    backgroundColor: 'rgba(231,76,60,0.15)',
    borderWidth: 1, borderColor: 'rgba(231,76,60,0.3)',
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
  },
  deleteBtnText: { color: C.red, fontSize: 12, fontWeight: '700' },
  addBtn: {
    backgroundColor: 'rgba(46,204,113,0.1)',
    borderWidth: 1, borderColor: 'rgba(46,204,113,0.3)',
    borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 16,
  },
  addBtnText: { color: C.green, fontWeight: '700', fontSize: 14 },
  sectionNote: { color: C.dimmed, fontSize: 12, marginBottom: 12, lineHeight: 18 },
  empty: { color: C.dimmed, textAlign: 'center', marginTop: 40, fontSize: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 8 },
  toggleRow: { flexDirection: 'row', gap: 12, marginVertical: 12 },
  toggleBtn: {
    flex: 1, padding: 10, borderRadius: 8, alignItems: 'center',
    borderWidth: 1, borderColor: C.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  toggleBtnActive: { backgroundColor: C.green, borderColor: C.green },
  toggleBtnText: { color: C.muted, fontWeight: '600', fontSize: 13 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: C.border, borderRadius: 10,
    color: C.text, padding: 14, fontSize: 14, marginBottom: 12,
  },
  resetBtn: {
    backgroundColor: C.green, borderRadius: 10, padding: 14,
    alignItems: 'center', marginTop: 4,
  },
  resetBtnText: { color: '#0B2A1A', fontWeight: '800', fontSize: 15 },
  resetMsg: { fontSize: 13, fontWeight: '600', marginBottom: 8, lineHeight: 18 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0F2B1A', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, borderTopWidth: 1, borderTopColor: C.border,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 },
});

export default AdminPanelScreen;
