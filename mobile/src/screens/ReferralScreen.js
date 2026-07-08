import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  ActivityIndicator, Alert, Share, Modal, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getReferralStats, getLiveUsers, getMyMarketPapers, sendDirectMessage } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function ReferralScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareModal, setShareModal] = useState(null);
  const [myPapers, setMyPapers] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([getReferralStats(), getLiveUsers()])
      .then(([r, l]) => { setStats(r.data); setLive(l.data); })
      .catch(() => Alert.alert('Error', 'Failed to load referral data'))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = async () => {
    try {
      await Share.share({ message: stats.referral_code });
    } catch {}
  };

  const shareInvite = async () => {
    const msg = `Join TestPrep with my referral code ${stats.referral_code} and get access to unlimited practice tests! Download the app and enter my code during setup.`;
    try { await Share.share({ message: msg }); } catch {}
  };

  const openSharePaper = async (user) => {
    setShareModal(user);
    if (!myPapers.length) {
      try {
        const r = await getMyMarketPapers();
        setMyPapers((r.data.papers || []).filter(p => p.status === 'published'));
      } catch {}
    }
  };

  const sendPaper = async (paper) => {
    if (!shareModal) return;
    setSending(true);
    try {
      const msg = `Hey! Check out my paper on TestPrep Marketplace: "${paper.title}" (${paper.questions_count} questions, ${paper.price === 0 ? 'Free' : `₹${paper.price}`}) 🎯`;
      await sendDirectMessage(shareModal.id, msg);
      Alert.alert('Sent!', `Paper shared with ${shareModal.name || shareModal.mobile}`);
      setShareModal(null);
    } catch { Alert.alert('Error', 'Failed to send'); }
    finally { setSending(false); }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const { referral_code, completed_count, progress_to_next, milestone_size, reward_amount, total_earned, referred_users, rewards } = stats || {};
  const progressPct = ((progress_to_next || 0) / milestone_size) * 100;

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
            <Text style={s.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={s.title}>Refer & Earn</Text>
          <Text style={s.subtitle}>Refer {milestone_size} friends → earn ₹{reward_amount} in wallet</Text>
        </View>

        {/* Code card */}
        <View style={s.codeCard}>
          <Text style={s.codeSub}>YOUR REFERRAL CODE</Text>
          <Text style={s.codeText}>{referral_code}</Text>
          <View style={s.btnRow}>
            <TouchableOpacity style={[s.btn, s.btnOutline, { flex: 1 }]} onPress={copyCode}>
              <Text style={s.btnOutlineText}>Copy Code</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.btn, { flex: 1 }]} onPress={shareInvite}>
              <Text style={s.btnText}>Share Invite</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Progress */}
        <View style={s.card}>
          <View style={s.progressHeader}>
            <Text style={s.cardTitle}>Progress to next ₹{reward_amount}</Text>
            <Text style={s.cardSub}>{progress_to_next}/{milestone_size}</Text>
          </View>
          <View style={s.track}>
            <View style={[s.fill, { width: `${progressPct}%` }]} />
          </View>
          <View style={s.statsRow}>
            <Text style={s.statText}>{completed_count} total completed</Text>
            <Text style={s.statText}>Total earned: ₹{total_earned || 0}</Text>
          </View>
          {rewards?.length > 0 && rewards.map(r => (
            <View key={r.id} style={s.rewardRow}>
              <Text style={{ fontSize: 13, color: colors.textMuted }}>Milestone {r.milestone}</Text>
              <Text style={{ fontSize: 13, color: colors.success, fontWeight: '700' }}>+₹{parseFloat(r.amount)}</Text>
            </View>
          ))}
        </View>

        {/* Live users */}
        {live && (
          <View style={s.card}>
            <View style={s.liveHeader}>
              <View style={s.liveDot} />
              <Text style={s.cardTitle}>{live.total_live} students online now</Text>
            </View>
            <View style={s.liveGrid}>
              {live.by_category?.map(c => (
                <View key={c.category_id} style={s.liveChip}>
                  <Text style={s.liveChipText}>{c.category_name}</Text>
                  <View style={s.liveCount}><Text style={s.liveCountText}>{c.live_count}</Text></View>
                </View>
              ))}
              {!live.by_category?.length && <Text style={{ color: colors.textMuted, fontSize: 13 }}>No students online right now</Text>}
            </View>
          </View>
        )}

        {/* Referred users */}
        <View style={s.card}>
          <Text style={s.cardTitle}>People You Referred ({referred_users?.length || 0})</Text>
          {!referred_users?.length ? (
            <Text style={s.empty}>No referrals yet. Share your code to get started!</Text>
          ) : referred_users.map(u => (
            <View key={u.id} style={s.userRow}>
              <View style={s.avatar}><Text style={s.avatarText}>{(u.name || u.mobile)?.[0]?.toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.userName}>{u.name || u.mobile}</Text>
                <Text style={s.userSub}>{u.category_name || 'No exam'} · {u.profile_completed ? '✅ Set up done' : '⏳ Pending setup'}</Text>
              </View>
              <View style={{ gap: 6 }}>
                <TouchableOpacity style={s.smallBtn} onPress={() => openSharePaper(u)}>
                  <Text style={s.smallBtnText}>📄 Paper</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Share Paper Modal */}
      <Modal visible={!!shareModal} transparent animationType="slide" onRequestClose={() => setShareModal(null)}>
        <View style={s.modalOverlay}>
          <View style={s.modal}>
            <Text style={s.modalTitle}>Share Paper with {shareModal?.name || shareModal?.mobile}</Text>
            {myPapers.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 14 }}>No published papers yet.</Text>
            ) : (
              <FlatList
                data={myPapers}
                keyExtractor={p => String(p.id)}
                renderItem={({ item: p }) => (
                  <TouchableOpacity style={s.paperItem} disabled={sending} onPress={() => sendPaper(p)}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{p.title}</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                      {p.questions_count} questions · {p.price === 0 ? 'Free' : `₹${p.price}`}
                    </Text>
                  </TouchableOpacity>
                )}
                style={{ maxHeight: 300 }}
              />
            )}
            <TouchableOpacity style={[s.btn, s.btnOutline, { marginTop: 8 }]} onPress={() => setShareModal(null)}>
              <Text style={s.btnOutlineText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, gap: spacing.lg },
  header: { gap: 4 },
  backBtn: { marginBottom: 8 },
  backText: { color: colors.primary, fontWeight: '600', fontSize: 15 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted },
  codeCard: {
    backgroundColor: 'rgba(108,71,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(108,71,255,0.4)',
    borderRadius: radius.lg, padding: spacing.lg, gap: 12,
  },
  codeSub: { fontSize: 11, color: colors.textMuted, letterSpacing: 1.5, fontWeight: '700' },
  codeText: { fontSize: 38, fontWeight: '900', color: colors.text, letterSpacing: 6, fontFamily: 'monospace' },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  btnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  card: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.lg, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  cardSub: { fontSize: 13, color: colors.textMuted },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { height: 8, backgroundColor: colors.bgElevated, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statText: { fontSize: 12, color: colors.textMuted },
  rewardRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.border },
  liveHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#22C55E' },
  liveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bgElevated, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  liveChipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  liveCount: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2 },
  liveCountText: { color: 'white', fontSize: 11, fontWeight: '800' },
  empty: { fontSize: 13, color: colors.textMuted },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: '700', fontSize: 15 },
  userName: { fontSize: 14, fontWeight: '600', color: colors.text },
  userSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  smallBtn: { backgroundColor: colors.bgElevated, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  smallBtnText: { fontSize: 12, fontWeight: '600', color: colors.text },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },
  modal: { backgroundColor: colors.bgCard, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.lg, gap: 14, maxHeight: '70%' },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  paperItem: { backgroundColor: colors.bgElevated, borderRadius: radius.sm, padding: 14, marginBottom: 8 },
});
