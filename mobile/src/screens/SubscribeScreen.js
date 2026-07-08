import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../store/authStore';
import { activateSubscription, payWithWallet, getWallet, getProfile } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

const SUBSCRIPTION_PRICE = 100;

const FEATURES = [
  '📝  Unlimited practice tests across all exams',
  '👥  Study groups with peer collaboration',
  '🛒  Create & sell your own question papers',
  '🔄  Spaced repetition revision reminders',
  '🏆  Leaderboards, streaks & badges',
  '♾️   Lifetime access — pay once',
];

export default function SubscribeScreen() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const { updateUser } = useAuthStore();

  useEffect(() => {
    getProfile().then(r => {
      if (r.data.user?.hasSubscription) updateUser({ hasSubscription: true });
    }).catch(() => {});

    getWallet()
      .then(r => setWalletBalance(parseFloat(r.data.wallet?.balance) || 0))
      .catch(() => setWalletBalance(0))
      .finally(() => setWalletLoading(false));
  }, []);

  const handleActivate = async () => {
    const trimmed = code.trim();
    if (!trimmed) { Alert.alert('Error', 'Enter a promo code'); return; }
    setLoading(true);
    try {
      await activateSubscription(trimmed);
      const r = await getProfile();
      updateUser(r.data.user);
    } catch (e) {
      const msg = e.response?.data?.message || 'Invalid or expired code';
      if (msg.toLowerCase().includes('already')) {
        try { const r = await getProfile(); updateUser(r.data.user); } catch {}
      } else {
        Alert.alert('Error', msg);
      }
    } finally { setLoading(false); }
  };

  const handleWalletPay = () => {
    Alert.alert(
      'Confirm Payment',
      `Pay ₹${SUBSCRIPTION_PRICE} from your wallet for lifetime access?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Pay Now', onPress: async () => {
            setPaying(true);
            try {
              await payWithWallet();
              const r = await getProfile();
              updateUser(r.data.user);
            } catch (e) {
              Alert.alert('Payment Failed', e.response?.data?.message || 'Something went wrong');
            } finally { setPaying(false); }
          }
        },
      ]
    );
  };

  const canPay = walletBalance !== null && walletBalance >= SUBSCRIPTION_PRICE;
  const shortfall = walletBalance !== null ? Math.max(0, SUBSCRIPTION_PRICE - walletBalance) : SUBSCRIPTION_PRICE;

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={s.hero}>
            <Text style={s.heroEmoji}>🎯</Text>
            <Text style={s.title}>TestPrep Platform</Text>
            <Text style={s.subtitle}>Unlock full access to practice tests, study groups, peer papers & more.</Text>
          </View>

          {/* Pricing */}
          <View style={s.pricingCard}>
            <View style={s.priceRow}>
              <Text style={s.price}>₹{SUBSCRIPTION_PRICE}</Text>
              <Text style={s.priceSub}> lifetime access</Text>
            </View>
            {FEATURES.map(f => (
              <Text key={f} style={s.feature}>{f}</Text>
            ))}
            <View style={s.comingSoonBanner}>
              <Text style={s.comingSoonText}>
                🔔  Payment gateway coming soon. Use a promo code or your wallet balance below to access for free.
              </Text>
            </View>
          </View>

          {/* Wallet pay */}
          <View style={s.card}>
            <Text style={s.sectionTitle}>Pay with Wallet</Text>
            {walletLoading ? (
              <View style={s.row}>
                <ActivityIndicator color={colors.primary} size="small" />
                <Text style={s.hint}>Checking balance…</Text>
              </View>
            ) : (
              <>
                <View style={s.balRow}>
                  <Text style={s.balLabel}>Your wallet balance</Text>
                  <Text style={[s.balAmount, canPay && { color: colors.success }]}>
                    ₹{walletBalance.toFixed(2)}
                  </Text>
                </View>
                {canPay ? (
                  <TouchableOpacity
                    style={[s.payBtn, paying && s.btnDisabled]}
                    disabled={paying}
                    onPress={handleWalletPay}
                  >
                    {paying
                      ? <ActivityIndicator color="white" />
                      : <Text style={s.payBtnText}>Pay ₹{SUBSCRIPTION_PRICE} from Wallet</Text>}
                  </TouchableOpacity>
                ) : (
                  <Text style={s.walletHint}>
                    You need ₹{shortfall.toFixed(0)} more in your wallet. Contact your admin to add funds.
                  </Text>
                )}
              </>
            )}
          </View>

          {/* Promo code */}
          <View style={s.card}>
            <Text style={s.sectionTitle}>Have a promo code?</Text>
            <TextInput
              style={s.input}
              placeholder="Enter code e.g. LAUNCH2025"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={t => setCode(t.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[s.applyBtn, (!code.trim() || loading) && s.btnDisabled]}
              disabled={!code.trim() || loading}
              onPress={handleActivate}
            >
              {loading
                ? <ActivityIndicator color="white" />
                : <Text style={s.applyBtnText}>Apply Code</Text>}
            </TouchableOpacity>
            <Text style={s.hint}>Contact your admin or institution for a promo code.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.lg },
  hero: { alignItems: 'center', gap: 8, paddingVertical: spacing.md },
  heroEmoji: { fontSize: 52 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  pricingCard: {
    backgroundColor: 'rgba(108,71,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(108,71,255,0.35)',
    borderRadius: radius.lg, padding: spacing.lg, gap: 12,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline' },
  price: { fontSize: 40, fontWeight: '800', color: colors.text },
  priceSub: { fontSize: 15, color: colors.textMuted },
  feature: { fontSize: 14, color: colors.text, lineHeight: 22 },
  comingSoonBanner: {
    backgroundColor: 'rgba(234,179,8,0.12)',
    borderWidth: 1, borderColor: 'rgba(234,179,8,0.3)',
    borderRadius: radius.sm, padding: 12, marginTop: 4,
  },
  comingSoonText: { fontSize: 13, color: colors.text, lineHeight: 20 },
  card: {
    backgroundColor: colors.bgCard,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: spacing.lg, gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.bgElevated, borderRadius: radius.sm, padding: 12,
  },
  balLabel: { fontSize: 13, color: colors.textMuted },
  balAmount: { fontSize: 22, fontWeight: '800', color: colors.text },
  payBtn: { backgroundColor: '#22C55E', borderRadius: radius.md, padding: 14, alignItems: 'center' },
  payBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  walletHint: { fontSize: 13, color: '#F59E0B', lineHeight: 18 },
  input: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.sm, padding: 12,
    color: colors.text, fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  applyBtn: { backgroundColor: '#22C55E', borderRadius: radius.md, padding: 14, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  applyBtnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  hint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  success: '#22C55E',
});
