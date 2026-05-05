import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTestResult } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function ResultScreen({ route, navigation }) {
  const { testId } = route.params;
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    getTestResult(testId)
      .then(r => { setResult(r.data.result); setLoading(false); })
      .catch(() => setLoading(false));
  }, [testId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!result) return null;

  const scoreColor = result.score >= 70 ? colors.success : result.score >= 40 ? colors.warning : colors.danger;
  const scoreEmoji = result.score >= 70 ? '🏆' : result.score >= 40 ? '👍' : '💪';
  const verdict = result.score >= 70 ? 'Excellent!' : result.score >= 40 ? 'Good effort!' : 'Keep practicing!';
  const mins = Math.floor((result.time_taken_seconds || 0) / 60);
  const secs = (result.time_taken_seconds || 0) % 60;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Score */}
        <Text style={styles.emoji}>{scoreEmoji}</Text>
        <Text style={[styles.score, { color: scoreColor }]}>{parseFloat(result.score).toFixed(1)}%</Text>
        <Text style={styles.verdict}>{verdict}</Text>

        {/* Stats grid */}
        <View style={styles.statsRow}>
          {[
            { label: 'Correct', value: result.correct, color: colors.success },
            { label: 'Wrong', value: result.incorrect, color: colors.danger },
            { label: 'Skipped', value: result.skipped, color: colors.textMuted },
            { label: 'Time', value: `${mins}:${String(secs).padStart(2,'0')}`, color: colors.text },
          ].map(s => (
            <View key={s.label} style={styles.statBox}>
              <Text style={[styles.statVal, { color: s.color }]}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Actions */}
        <TouchableOpacity style={styles.btnPrimary} onPress={() => navigation.navigate('Dashboard')}>
          <Text style={styles.btnText}>New Test 🚀</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnOutline} onPress={() => setShowReview(v => !v)}>
          <Text style={styles.btnOutlineText}>{showReview ? 'Hide' : 'Review'} Answers 📋</Text>
        </TouchableOpacity>

        {/* Question Review */}
        {showReview && result.questions?.map((q, i) => {
          const opts = { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d };
          const borderColor = q.user_answer == null ? colors.border : q.is_correct ? colors.success : colors.danger;
          return (
            <View key={i} style={[styles.reviewCard, { borderColor }]}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewBadge}>Q{i + 1}</Text>
                <Text style={[styles.reviewStatus, {
                  color: q.user_answer == null ? colors.warning : q.is_correct ? colors.success : colors.danger
                }]}>
                  {q.user_answer == null ? 'Skipped' : q.is_correct ? '✓ Correct' : '✗ Wrong'}
                </Text>
              </View>
              <Text style={styles.reviewQ}>{q.question_text}</Text>
              {['A', 'B', 'C', 'D'].map(opt => {
                const isCorrectOpt = q.correct_option === opt;
                const isUserAns = q.user_answer === opt && !q.is_correct;
                return (
                  <View key={opt} style={[styles.reviewOpt, {
                    backgroundColor: isCorrectOpt ? 'rgba(34,197,94,0.12)' : isUserAns ? 'rgba(239,68,68,0.12)' : 'transparent',
                  }]}>
                    <Text style={{ color: isCorrectOpt ? colors.success : colors.textMuted, fontWeight: '700' }}>{opt}. </Text>
                    <Text style={{ color: colors.text, flex: 1, fontSize: 14 }}>{opts[opt]}</Text>
                    {isCorrectOpt && <Text style={{ color: colors.success, fontSize: 12 }}>✓</Text>}
                  </View>
                );
              })}
              {q.explanation ? (
                <Text style={styles.explanation}>💡 {q.explanation}</Text>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  content: { padding: spacing.lg, alignItems: 'center', gap: 16 },
  emoji: { fontSize: 64 },
  score: { fontSize: 72, fontWeight: '800' },
  verdict: { fontSize: 18, color: colors.textMuted },
  statsRow: { flexDirection: 'row', gap: 10, width: '100%' },
  statBox: {
    flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md,
    padding: 14, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.border,
  },
  statVal: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.textMuted },
  btnPrimary: {
    width: '100%', backgroundColor: colors.primary,
    borderRadius: radius.md, padding: 16, alignItems: 'center',
  },
  btnOutline: {
    width: '100%', borderRadius: radius.md, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  btnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  reviewCard: {
    width: '100%', backgroundColor: colors.bgCard, borderRadius: radius.md,
    padding: 16, borderWidth: 2, gap: 8,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewBadge: { fontSize: 13, fontWeight: '700', color: colors.primary },
  reviewStatus: { fontSize: 13, fontWeight: '600' },
  reviewQ: { fontWeight: '600', color: colors.text, fontSize: 15, lineHeight: 22 },
  reviewOpt: { flexDirection: 'row', padding: 8, borderRadius: 6, alignItems: 'flex-start' },
  explanation: {
    fontSize: 13, color: colors.textMuted, fontStyle: 'italic',
    backgroundColor: colors.bgElevated, padding: 10, borderRadius: 8, lineHeight: 20,
  },
});
