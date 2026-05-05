import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../store/authStore';
import { colors, spacing, radius } from '../utils/theme';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const initial = user?.name?.[0]?.toUpperCase() || user?.mobile?.[0] || '?';

  const InfoRow = ({ label, value }) => (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value || '—'}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.name}>{user?.name || 'User'}</Text>
          <Text style={styles.mobile}>+91 {user?.mobile}</Text>
        </View>

        {/* Info card */}
        <View style={styles.card}>
          <InfoRow label="Course" value={user?.category?.name} />
          <View style={styles.divider} />
          <InfoRow label="Institute" value={user?.institute?.name || 'Independent'} />
          <View style={styles.divider} />
          <InfoRow
            label="Member Since"
            value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : null}
          />
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, alignItems: 'center', gap: 20 },
  avatarWrap: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  avatar: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 36, fontWeight: '800', color: 'white' },
  name: { fontSize: 24, fontWeight: '800', color: colors.text },
  mobile: { fontSize: 15, color: colors.textMuted },
  card: {
    width: '100%', backgroundColor: colors.bgCard, borderRadius: radius.lg,
    padding: spacing.lg, borderWidth: 1, borderColor: colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  rowLabel: { fontSize: 14, color: colors.textMuted },
  rowValue: { fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'right', flex: 1, marginLeft: 12 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  logoutBtn: {
    width: '100%', backgroundColor: 'rgba(239,68,68,0.12)',
    borderRadius: radius.md, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: colors.danger,
  },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 16 },
});
