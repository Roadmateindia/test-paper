import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { getRevisions, getCompletedRevisions, triggerRevisionCheck, getRevisionConfig } from '../utils/api';
import api from '../utils/api';

const TYPE_COLOR = { '7day': colors.primary, '30day': '#FF8C00', '90day': '#FF4D4F' };
const TYPE_LABEL = { '7day': '7-Day', '30day': '30-Day', '90day': '90-Day' };

export default function RevisionScreen({ navigation }) {
  const [due, setDue] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('due');
  const [starting, setStarting] = useState(null);
  const [config, setConfig] = useState(null);
  const [triggering, setTriggering] = useState(false);

  const reload = () => Promise.all([
    getRevisions().then(({ data }) => { setDue(data.due); setUpcoming(data.upcoming); }),
    getCompletedRevisions().then(({ data }) => setCompleted(data.completed)),
  ]).catch(() => Alert.alert('Error', 'Failed to load revisions'));

  useEffect(() => {
    reload().finally(() => setLoading(false));
    getRevisionConfig().then(({ data }) => setConfig(data)).catch(() => {});
  }, []);

  const handleTrigger = async () => {
    setTriggering(true);
    try {
      const { data } = await triggerRevisionCheck();
      Alert.alert('Done!', `Processed ${data.processed} revision(s). Check "Due Now" tab.`);
      setTab('due');
      await reload();
    } catch {
      Alert.alert('Error', 'Trigger failed');
    } finally { setTriggering(false); }
  };

  // Normalize any value MySQL might return (Date object, ISO string, DATE string, null)
  const toDateStr = (v) => {
    if (!v) return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    return String(v).slice(0, 10);
  };

  const studiedAgo = (dateInput) => {
    const ds = toDateStr(dateInput);
    if (!ds) return '—';
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = new Date(ds + 'T00:00:00');
    if (isNaN(d.getTime())) return '—';
    const diff = Math.round((today - d) / 86400000);
    if (diff <= 0) return 'today';
    if (diff === 1) return 'yesterday';
    return `${diff} days ago`;
  };

  const startRevision = async (rev) => {
    if (!rev.peer_paper_id) {
      return Alert.alert('No Paper', 'No paper linked to this revision yet. Create a peer paper for this topic first.');
    }
    setStarting(rev.id);
    try {
      const { data } = await api.post(`/revision/${rev.id}/start`);
      navigation.navigate('PeerPaperSolve', {
        paperId: rev.peer_paper_id,
        assignmentId: data.assignment_id,
        title: `${TYPE_LABEL[rev.revision_type]} Revision: ${rev.topic}`,
        revisionId: rev.id,
      });
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to start revision');
    } finally { setStarting(null); }
  };

  const RevCard = ({ rev, isDue }) => (
    <View style={[s.card, isDue && rev.peer_paper_id && { borderColor: colors.primary + '66' }]}>
      <View style={[s.typeBadge, { backgroundColor: TYPE_COLOR[rev.revision_type] + '22' }]}>
        <Text style={[s.typeText, { color: TYPE_COLOR[rev.revision_type] }]}>{TYPE_LABEL[rev.revision_type]} Revision</Text>
      </View>
      <Text style={s.topic}>{rev.topic}</Text>
      {rev.subject ? <Text style={s.subject}>{rev.subject}</Text> : null}
      <Text style={s.meta}>Studied {studiedAgo(rev.study_date)}{isDue ? ' · Due now!' : ` · ${rev.scheduled_date}`}</Text>
      {isDue && (
        <TouchableOpacity
          style={[s.revBtn, !rev.peer_paper_id && s.revBtnDisabled]}
          onPress={() => startRevision(rev)}
          disabled={starting === rev.id}
        >
          <Text style={s.revBtnText}>
            {starting === rev.id ? '...' : rev.peer_paper_id ? 'Revise Now →' : 'No paper yet'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      {config?.test_mode && (
        <View style={s.testBanner}>
          <Text style={s.testBannerText}>
            ⚡ Test Mode: 7d={config.schedule['7day']}  30d={config.schedule['30day']}  90d={config.schedule['90day']}
          </Text>
          <TouchableOpacity
            style={s.triggerBtn}
            onPress={handleTrigger}
            disabled={triggering}
          >
            <Text style={s.triggerBtnText}>{triggering ? '...' : '▶ Run Now'}</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={s.header}>
        <Text style={s.headerTitle}>Revision Schedule</Text>
        <View style={s.counters}>
          <View style={s.counter}><Text style={s.counterNum}>{due.length}</Text><Text style={s.counterLbl}>Due</Text></View>
          <View style={s.counter}><Text style={s.counterNum}>{upcoming.length}</Text><Text style={s.counterLbl}>Upcoming</Text></View>
          <View style={s.counter}><Text style={s.counterNum}>{completed.length}</Text><Text style={s.counterLbl}>Done</Text></View>
        </View>
      </View>

      <View style={s.tabRow}>
        {[['due', `Due (${due.length})`], ['upcoming', 'Upcoming'], ['done', 'Completed']].map(([key, label]) => (
          <TouchableOpacity key={key} style={[s.tab, tab === key && s.tabActive]} onPress={() => setTab(key)}>
            <Text style={[s.tabText, tab === key && s.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 10 }}>
          {tab === 'due' && (
            due.length === 0 ? (
              <View style={s.allDone}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>🎉</Text>
                <Text style={s.allDoneTitle}>All caught up!</Text>
                <Text style={s.allDoneDesc}>No revisions due. Keep logging your studies!</Text>
              </View>
            ) : (
              <>
                <View style={s.dueAlert}>
                  <Text style={s.dueAlertText}>📚 {due.length} revision{due.length > 1 ? 's' : ''} due today!</Text>
                </View>
                {due.map((r) => <RevCard key={r.id} rev={r} isDue />)}
              </>
            )
          )}
          {tab === 'upcoming' && (
            upcoming.length === 0 ? <Text style={s.emptyText}>No upcoming revisions yet.</Text> :
            upcoming.map((r) => <RevCard key={r.id} rev={r} isDue={false} />)
          )}
          {tab === 'done' && (
            completed.length === 0 ? <Text style={s.emptyText}>No completed revisions yet.</Text> :
            completed.map((r) => (
              <View key={r.id} style={[s.card, { opacity: 0.7 }]}>
                <View style={[s.typeBadge, { backgroundColor: '#22CC6C22' }]}>
                  <Text style={[s.typeText, { color: '#22CC6C' }]}>{TYPE_LABEL[r.revision_type]} ✓</Text>
                </View>
                <Text style={s.topic}>{r.topic}</Text>
                <Text style={s.meta}>Studied {studiedAgo(r.study_date)} · {r.scheduled_date}</Text>
              </View>
            ))
          )}

          {/* How it works */}
          <View style={s.infoBox}>
            <Text style={s.infoTitle}>How Spaced Repetition Works</Text>
            <Text style={s.infoText}>📖 Day 0: Study  →  🔄 Day 7: Revise  →  💪 Day 30: Revise  →  🏆 Day 90: Master</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  testBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primary, margin: spacing.md, marginBottom: 0, borderRadius: radius.md, padding: 10 },
  testBannerText: { color: '#fff', fontSize: 12, fontWeight: '700', flex: 1 },
  triggerBtn: { backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  triggerBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  header: { padding: spacing.md, paddingBottom: 8, gap: 12 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  counters: { flexDirection: 'row', gap: 10 },
  counter: { backgroundColor: colors.bgCard, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  counterNum: { fontSize: 20, fontWeight: '800', color: colors.primary },
  counterLbl: { fontSize: 11, color: colors.textMuted },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border, marginHorizontal: spacing.md },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { color: colors.textMuted, fontWeight: '600', fontSize: 12 },
  tabTextActive: { color: colors.primary },
  dueAlert: { backgroundColor: colors.primary + '22', borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.primary + '44' },
  dueAlertText: { color: colors.primaryLight, fontWeight: '600', fontSize: 14 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  typeBadge: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 10, borderRadius: 20, marginBottom: 8 },
  typeText: { fontSize: 11, fontWeight: '700' },
  topic: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 4 },
  subject: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  meta: { fontSize: 12, color: colors.textMuted },
  revBtn: { marginTop: 12, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  revBtnDisabled: { backgroundColor: colors.bgElevated },
  revBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  allDone: { alignItems: 'center', padding: 40 },
  allDoneTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 },
  allDoneDesc: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  emptyText: { color: colors.textMuted, textAlign: 'center', padding: 40 },
  infoBox: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginTop: 8 },
  infoTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 8 },
  infoText: { fontSize: 13, color: colors.textMuted, lineHeight: 20 },
});
