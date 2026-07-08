import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView,
  Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import useAuthStore from '../store/authStore';
import { getCategories } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function ProfileScreen() {
  const { user, logout, updateProfile } = useAuthStore();
  const navigation = useNavigation();
  const [showExamModal, setShowExamModal] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catsLoading, setCatsLoading] = useState(false);
  const [selectedCat, setSelectedCat] = useState(null);
  const [saving, setSaving] = useState(false);

  // Load categories on mount so they're ready when user opens the modal
  useEffect(() => {
    setCatsLoading(true);
    getCategories()
      .then(r => setCategories(r.data.categories || []))
      .catch(() => {})
      .finally(() => setCatsLoading(false));
  }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: logout },
    ]);
  };

  const handleChangeExam = async () => {
    if (!selectedCat || selectedCat.id === user?.category?.id) {
      setShowExamModal(false);
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ categoryId: selectedCat.id });
      setShowExamModal(false);
      setSelectedCat(null);
      Alert.alert('Done', `Exam changed to ${selectedCat.name}`);
    } catch {
      Alert.alert('Error', 'Failed to update exam. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const initial = user?.name?.[0]?.toUpperCase() || user?.mobile?.[0] || '?';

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
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Course</Text>
            <Text style={styles.rowValue}>{user?.category?.name || '—'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Institute</Text>
            <Text style={styles.rowValue}>{user?.institute?.name || 'Independent'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Member Since</Text>
            <Text style={styles.rowValue}>
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
                : '—'}
            </Text>
          </View>
        </View>

        {/* Change Exam */}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => { setSelectedCat(null); setShowExamModal(true); }}
        >
          <Text style={styles.actionBtnText}>🎓 Change Exam / Course</Text>
        </TouchableOpacity>

        {/* Requests */}
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Requests')}>
          <Text style={styles.actionBtnText}>📋 Request Questions / Subject</Text>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── Change Exam Modal ── */}
      <Modal
        visible={showExamModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExamModal(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Change Exam / Course</Text>
            <Text style={styles.modalSub}>Current: {user?.category?.name || '—'}</Text>

            {catsLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : (
              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                {categories.map(cat => {
                  const isCurrent = cat.id === (user?.category?.id || user?.categoryId);
                  const isSelected = selectedCat?.id === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.catCard, isSelected && styles.catCardActive, isCurrent && styles.catCardCurrent]}
                      onPress={() => !isCurrent && setSelectedCat(cat)}
                      activeOpacity={isCurrent ? 1 : 0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.catName}>{cat.name}</Text>
                        {cat.description ? (
                          <Text style={styles.catDesc}>{cat.description.substring(0, 60)}</Text>
                        ) : null}
                      </View>
                      {isCurrent && <Text style={styles.currentBadge}>Current</Text>}
                      {isSelected && !isCurrent && <Text style={styles.checkMark}>✓</Text>}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline, { flex: 1 }]}
                onPress={() => setShowExamModal(false)}
              >
                <Text style={styles.btnOutlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary, { flex: 2 },
                  (!selectedCat || selectedCat.id === (user?.category?.id || user?.categoryId) || saving) && styles.btnDisabled]}
                disabled={!selectedCat || saving}
                onPress={handleChangeExam}
              >
                {saving
                  ? <ActivityIndicator color="white" />
                  : <Text style={styles.btnText}>Confirm Change</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, alignItems: 'center', gap: 20 },

  avatarWrap: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 36, fontWeight: '800', color: 'white' },
  name: { fontSize: 24, fontWeight: '800', color: colors.text },
  mobile: { fontSize: 15, color: colors.textMuted },

  card: { width: '100%', backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  rowLabel: { fontSize: 14, color: colors.textMuted },
  rowValue: { fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'right', flex: 1, marginLeft: 12 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },

  actionBtn: { width: '100%', backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  actionBtnText: { color: colors.text, fontWeight: '700', fontSize: 15 },

  logoutBtn: { width: '100%', backgroundColor: 'rgba(239,68,68,0.12)', borderRadius: radius.md, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.danger },
  logoutText: { color: colors.danger, fontWeight: '700', fontSize: 16 },

  // Modal
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  modalSub: { fontSize: 13, color: colors.textMuted, marginTop: -8 },

  catCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgElevated, borderRadius: radius.md, padding: 14, marginBottom: 8, borderWidth: 2, borderColor: colors.border },
  catCardActive: { borderColor: colors.primary, backgroundColor: 'rgba(108,71,255,0.1)' },
  catCardCurrent: { opacity: 0.5 },
  catName: { fontSize: 15, fontWeight: '600', color: colors.text },
  catDesc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  currentBadge: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  checkMark: { fontSize: 18, color: colors.primary, fontWeight: '800' },

  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: { borderRadius: radius.md, padding: 14, alignItems: 'center' },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1, borderColor: colors.border },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 15 },
});
