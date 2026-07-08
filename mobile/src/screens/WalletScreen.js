import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, Modal, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getWallet, requestWithdrawal } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function WalletScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ amount: '', upi_id: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const r = await getWallet();
      setData(r.data);
    } catch (e) { Alert.alert('Error', 'Failed to load wallet'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleWithdraw = async () => {
    if (!form.amount || !form.upi_id) { Alert.alert('Error', 'Fill all fields'); return; }
    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt < 10) { Alert.alert('Error', 'Minimum withdrawal is ₹10'); return; }
    setSubmitting(true);
    try {
      await requestWithdrawal(amt, form.upi_id);
      Alert.alert('Submitted!', 'Withdrawal request submitted. Processing in 2–3 business days.');
      setModal(false);
      setForm({ amount: '', upi_id: '' });
      load();
    } catch (e) { Alert.alert('Error', e.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </SafeAreaView>
    );
  }

  const { wallet, transactions, withdrawals } = data;
  const bal = parseFloat(wallet.balance) || 0;
  const earned = parseFloat(wallet.total_earned) || 0;
  const withdrawn = parseFloat(wallet.total_withdrawn) || 0;
  const pendingWDs = withdrawals.filter(w => w.status === 'pending');
  const doneWDs = withdrawals.filter(w => w.status !== 'pending');

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>← Back</Text></TouchableOpacity>
        <Text style={s.navTitle}>My Wallet</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Balance card */}
        <View style={s.balCard}>
          <Text style={s.balLabel}>Available Balance</Text>
          <Text style={s.balAmount}>₹{bal.toFixed(2)}</Text>
          <View style={s.balMeta}>
            <Text style={s.balMetaText}>Earned: <Text style={{ color: '#22C55E', fontWeight: '700' }}>₹{earned.toFixed(2)}</Text></Text>
            <Text style={s.balMetaText}>Withdrawn: <Text style={{ fontWeight: '700' }}>₹{withdrawn.toFixed(2)}</Text></Text>
          </View>
          <TouchableOpacity
            style={[s.withdrawBtn, bal < 10 && s.btnDisabled]}
            disabled={bal < 10}
            onPress={() => setModal(true)}
          >
            <Text style={s.withdrawBtnText}>Withdraw to UPI</Text>
          </TouchableOpacity>
          {bal < 10 && <Text style={s.minHint}>Minimum withdrawal is ₹10</Text>}
        </View>

        {/* Pending withdrawals */}
        {pendingWDs.length > 0 && (
          <View style={s.pendingBox}>
            <Text style={s.pendingTitle}>Pending Withdrawals</Text>
            {pendingWDs.map(w => (
              <View key={w.id} style={s.pendingRow}>
                <Text style={s.pendingText}>₹{w.amount} → {w.upi_id}</Text>
                <View style={s.badgeWarning}><Text style={s.badgeText}>Processing</Text></View>
              </View>
            ))}
          </View>
        )}

        {/* Transactions */}
        <Text style={s.sectionTitle}>Transaction History</Text>
        {transactions.length === 0 ? (
          <View style={s.emptyCard}>
            <Text style={s.emptyText}>No transactions yet.{'\n'}Create and sell papers to earn!</Text>
          </View>
        ) : transactions.map(t => (
          <View key={t.id} style={s.txCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.txDesc}>{t.description}</Text>
              <Text style={s.txDate}>{new Date(t.created_at).toLocaleDateString()}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[s.txAmount, { color: t.type === 'credit' ? '#22C55E' : '#EF4444' }]}>
                {t.type === 'credit' ? '+' : '−'}₹{parseFloat(t.amount).toFixed(2)}
              </Text>
              <Text style={s.txBal}>Bal: ₹{parseFloat(t.balance_after).toFixed(2)}</Text>
            </View>
          </View>
        ))}

        {/* Withdrawal history */}
        {doneWDs.length > 0 && (
          <>
            <Text style={s.sectionTitle}>Withdrawal History</Text>
            {doneWDs.map(w => (
              <View key={w.id} style={s.txCard}>
                <View style={{ flex: 1 }}>
                  <Text style={s.txDesc}>₹{w.amount} → {w.upi_id}</Text>
                  <Text style={s.txDate}>{new Date(w.created_at).toLocaleDateString()}</Text>
                </View>
                <View style={[s.badge, w.status === 'paid' ? s.badgeSuccess : s.badgeDanger]}>
                  <Text style={s.badgeText}>{w.status}</Text>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Withdrawal Modal */}
      <Modal visible={modal} transparent animationType="fade" onRequestClose={() => setModal(false)}>
        <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={() => setModal(false)}>
          <TouchableOpacity style={s.modalBox} activeOpacity={1}>
            <Text style={s.modalTitle}>Withdraw to UPI</Text>
            <Text style={s.modalSub}>Available: ₹{bal.toFixed(2)} · Minimum ₹10</Text>

            <Text style={s.label}>Amount (₹)</Text>
            <TextInput style={s.input} placeholder="e.g. 50" placeholderTextColor={colors.textMuted}
              keyboardType="numeric" value={form.amount}
              onChangeText={v => setForm(f => ({ ...f, amount: v }))} />

            <Text style={s.label}>UPI ID</Text>
            <TextInput style={s.input} placeholder="name@upi" placeholderTextColor={colors.textMuted}
              value={form.upi_id} onChangeText={v => setForm(f => ({ ...f, upi_id: v }))}
              autoCapitalize="none" />

            <Text style={s.hint}>Withdrawals are processed within 2–3 business days.</Text>

            <View style={s.modalBtns}>
              <TouchableOpacity style={[s.btnOutline, { flex: 1 }]} onPress={() => setModal(false)}>
                <Text style={s.btnOutlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.btnPrimary, { flex: 1 }, submitting && s.btnDisabled]}
                disabled={submitting} onPress={handleWithdraw}>
                {submitting ? <ActivityIndicator color="#fff" size="small" /> : <Text style={s.btnText}>Request</Text>}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.primary, fontSize: 15, fontWeight: '600', width: 60 },
  navTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  scroll: { padding: spacing.lg, gap: 14, paddingBottom: 40 },
  balCard: { background: 'transparent', backgroundColor: 'rgba(108,71,255,0.12)', borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(108,71,255,0.3)', padding: spacing.lg, gap: 10 },
  balLabel: { fontSize: 13, color: colors.textMuted },
  balAmount: { fontSize: 44, fontWeight: '800', color: colors.text },
  balMeta: { flexDirection: 'row', gap: 20 },
  balMetaText: { fontSize: 13, color: colors.textMuted },
  withdrawBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  withdrawBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  minHint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  pendingBox: { backgroundColor: 'rgba(245,158,11,0.08)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.3)', borderRadius: radius.lg, padding: spacing.md, gap: 8 },
  pendingTitle: { fontSize: 14, fontWeight: '700', color: '#F59E0B' },
  pendingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pendingText: { fontSize: 13, color: colors.text },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  txCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  txDesc: { fontSize: 13, fontWeight: '500', color: colors.text },
  txDate: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700' },
  txBal: { fontSize: 11, color: colors.textMuted },
  emptyCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 32, alignItems: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeSuccess: { backgroundColor: 'rgba(34,197,94,0.15)' },
  badgeDanger: { backgroundColor: 'rgba(239,68,68,0.15)' },
  badgeWarning: { backgroundColor: 'rgba(245,158,11,0.15)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '600', color: colors.text },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  modalBox: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, width: '100%', gap: 12, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  modalSub: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 12, color: colors.text, fontSize: 14 },
  hint: { fontSize: 12, color: colors.textMuted },
  modalBtns: { flexDirection: 'row', gap: 10 },
  btnPrimary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
