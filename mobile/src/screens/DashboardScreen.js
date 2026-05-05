import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Modal, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../store/authStore';
import { getUserStats, getSubjects, createTest } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function DashboardScreen({ navigation }) {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [config, setConfig] = useState({ subjectId: null, numQuestions: 10, timeLimitMinutes: 30 });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getUserStats().then(r => setStats(r.data.stats)).catch(() => {});
    if (user?.category?.id) {
      getSubjects(user.category.id).then(r => setSubjects(r.data.subjects)).catch(() => {});
    }
  }, []);

  const handleCreateTest = async () => {
    setCreating(true);
    try {
      const { data } = await createTest({
        subjectId: config.subjectId || undefined,
        numQuestions: config.numQuestions,
        timeLimitMinutes: config.timeLimitMinutes,
      });
      setShowModal(false);
      navigation.navigate('Test', { testId: data.test.testId });
    } catch (err) {
      const errData = err.response?.data;
      if (err.response?.status === 409 && errData?.activeTestId) {
        setShowModal(false);
        navigation.navigate('Test', { testId: errData.activeTestId });
      } else {
        Alert.alert('Error', errData?.message || 'Failed to create test');
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Welcome */}
        <Text style={styles.welcome}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
        <Text style={styles.sub}>{user?.category?.name} · {user?.institute?.name || 'Independent'}</Text>

        {/* Stats */}
        {stats && (
          <View style={styles.statsRow}>
            {[
              { label: 'Tests', value: stats.completed_tests || 0, emoji: '📝' },
              { label: 'Avg Score', value: `${parseFloat(stats.avg_score || 0).toFixed(0)}%`, emoji: '📊' },
              { label: 'Best', value: `${parseFloat(stats.best_score || 0).toFixed(0)}%`, emoji: '🏆' },
              { label: 'Qs Seen', value: stats.unique_questions_seen || 0, emoji: '🧠' },
            ].map(s => (
              <View key={s.label} style={styles.statCard}>
                <Text style={styles.statEmoji}>{s.emoji}</Text>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* CTA */}
        <TouchableOpacity style={styles.cta} onPress={() => setShowModal(true)}>
          <Text style={styles.ctaTitle}>Ready to practice?</Text>
          <Text style={styles.ctaSub}>Start a new test with fresh questions</Text>
          <View style={styles.ctaBtn}>
            <Text style={styles.ctaBtnText}>Start Test →</Text>
          </View>
        </TouchableOpacity>

        {/* Recent tests */}
        {stats?.recentTests?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Tests</Text>
            {stats.recentTests.map(test => (
              <TouchableOpacity
                key={test.id}
                style={styles.testCard}
                onPress={() => test.status === 'completed' && navigation.navigate('Result', { testId: test.id })}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.testTitle}>{test.title || 'Practice Test'}</Text>
                  <Text style={styles.testMeta}>{test.total_questions} questions · {new Date(test.created_at).toLocaleDateString()}</Text>
                </View>
                {test.score != null && (
                  <Text style={[styles.testScore, { color: test.score >= 70 ? colors.success : test.score >= 40 ? colors.warning : colors.danger }]}>
                    {parseFloat(test.score).toFixed(0)}%
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      {/* Create Test Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Configure Test</Text>

            <Text style={styles.configLabel}>Subject (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  style={[styles.chip, !config.subjectId && styles.chipActive]}
                  onPress={() => setConfig(c => ({ ...c, subjectId: null }))}
                >
                  <Text style={[styles.chipText, !config.subjectId && styles.chipTextActive]}>All</Text>
                </TouchableOpacity>
                {subjects.map(s => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.chip, config.subjectId === s.id && styles.chipActive]}
                    onPress={() => setConfig(c => ({ ...c, subjectId: s.id }))}
                  >
                    <Text style={[styles.chipText, config.subjectId === s.id && styles.chipTextActive]}>{s.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.configLabel}>Questions</Text>
            <View style={styles.chipRow}>
              {[5, 10, 20, 30].map(n => (
                <TouchableOpacity
                  key={n}
                  style={[styles.chip, config.numQuestions === n && styles.chipActive]}
                  onPress={() => setConfig(c => ({ ...c, numQuestions: n }))}
                >
                  <Text style={[styles.chipText, config.numQuestions === n && styles.chipTextActive]}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.configLabel}>Time Limit</Text>
            <View style={styles.chipRow}>
              {[10, 15, 30, 60].map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.chip, config.timeLimitMinutes === t && styles.chipActive]}
                  onPress={() => setConfig(c => ({ ...c, timeLimitMinutes: t }))}
                >
                  <Text style={[styles.chipText, config.timeLimitMinutes === t && styles.chipTextActive]}>{t} min</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.btn, styles.btnOutline]} onPress={() => setShowModal(false)}>
                <Text style={styles.btnOutlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary, { flex: 2 }]} onPress={handleCreateTest} disabled={creating}>
                {creating ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Start Test 🚀</Text>}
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
  scroll: { flex: 1 },
  content: { padding: spacing.lg, gap: 20 },
  welcome: { fontSize: 28, fontWeight: '800', color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border },
  statEmoji: { fontSize: 18 },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textMuted },
  cta: { background: 'transparent', backgroundColor: colors.primary, borderRadius: radius.lg, padding: 24, gap: 6 },
  ctaTitle: { fontSize: 20, fontWeight: '800', color: 'white' },
  ctaSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  ctaBtn: { backgroundColor: 'white', borderRadius: 100, paddingVertical: 10, paddingHorizontal: 20, alignSelf: 'flex-start', marginTop: 8 },
  ctaBtnText: { color: colors.primary, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  testCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.border },
  testTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  testMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  testScore: { fontSize: 20, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: colors.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: 12 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  configLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, backgroundColor: colors.bgElevated, borderRadius: 100, borderWidth: 2, borderColor: colors.border },
  chipActive: { borderColor: colors.primary, backgroundColor: 'rgba(108,71,255,0.2)' },
  chipText: { color: colors.textMuted, fontWeight: '600', fontSize: 14 },
  chipTextActive: { color: colors.primaryLight },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btn: { flex: 1, borderRadius: radius.md, padding: 14, alignItems: 'center' },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1, borderColor: colors.border },
  btnText: { color: 'white', fontWeight: '700', fontSize: 15 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 15 },
});
