import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMarketPaperForSolve, submitMarketPaperAttempt, getMarketPaperForReview } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

const OPTIONS = ['a', 'b', 'c', 'd'];

export default function MarketSolveScreen({ navigation, route }) {
  const { paperId, title } = route.params;
  const [paper, setPaper] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState('solve'); // 'solve' | 'result' | 'review'
  const [result, setResult] = useState(null);
  const [reviewData, setReviewData] = useState(null);

  useEffect(() => {
    getMarketPaperForSolve(paperId)
      .then(r => { setPaper(r.data.paper); setQuestions(r.data.questions); })
      .catch(e => {
        Alert.alert('Error', e.response?.data?.message || 'Cannot access paper');
        navigation.goBack();
      })
      .finally(() => setLoading(false));
  }, [paperId]);

  // Prevent accidental back during solve
  useEffect(() => {
    if (mode !== 'solve') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert('Leave Paper?', 'Your progress will be lost.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => navigation.goBack() },
      ]);
      return true;
    });
    return () => sub.remove();
  }, [mode]);

  const handleSubmit = () => {
    const answered = Object.keys(answers).length;
    const doSubmit = async () => {
      setSubmitting(true);
      try {
        const r = await submitMarketPaperAttempt(paperId, answers);
        setResult(r.data);
        setMode('result');
      } catch { Alert.alert('Error', 'Submission failed. Try again.'); }
      finally { setSubmitting(false); }
    };
    if (answered < questions.length) {
      Alert.alert('Submit?', `You've answered ${answered}/${questions.length} questions. Submit anyway?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit', onPress: doSubmit },
      ]);
    } else {
      doSubmit();
    }
  };

  const loadReview = async () => {
    try {
      const r = await getMarketPaperForReview(paperId);
      setReviewData(r.data.questions);
      setMode('review');
    } catch { Alert.alert('Error', 'Failed to load review'); }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </SafeAreaView>
    );
  }

  /* ── Result ── */
  if (mode === 'result' && result) {
    const pct = parseFloat(result.score);
    const scoreColor = pct >= 70 ? '#22C55E' : pct >= 40 ? '#F59E0B' : '#EF4444';
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <View style={s.resultCard}>
            <Text style={s.resultEmoji}>{pct >= 70 ? '🏆' : pct >= 40 ? '👍' : '📚'}</Text>
            <Text style={[s.resultScore, { color: scoreColor }]}>{pct.toFixed(1)}%</Text>
            <Text style={s.resultSub}>{result.correct} correct out of {result.total} questions</Text>
            <TouchableOpacity style={s.btnPrimary} onPress={loadReview}>
              <Text style={s.btnText}>Review Answers</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnOutline} onPress={() => navigation.goBack()}>
              <Text style={s.btnOutlineText}>Back to Marketplace</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  /* ── Review ── */
  if (mode === 'review' && reviewData) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.navBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>← Back</Text></TouchableOpacity>
          <Text style={s.navTitle} numberOfLines={1}>Review</Text>
          <View style={{ width: 60 }} />
        </View>
        <ScrollView contentContainerStyle={s.scroll}>
          {reviewData.map((q, i) => {
            const ua = answers[q.id]?.toUpperCase();
            const correct = ua === q.correct_option;
            const borderColor = correct ? '#22C55E' : ua ? '#EF4444' : colors.border;
            return (
              <View key={q.id} style={[s.reviewCard, { borderColor }]}>
                <Text style={s.reviewQText}>{i + 1}. {q.question_text}</Text>
                {OPTIONS.filter(o => q[`option_${o}`]).map(opt => {
                  const O = opt.toUpperCase();
                  const isCorrect = O === q.correct_option;
                  const isUser = O === ua;
                  return (
                    <View key={opt} style={[
                      s.reviewOpt,
                      isCorrect && s.reviewOptCorrect,
                      isUser && !isCorrect && s.reviewOptWrong,
                    ]}>
                      <Text style={[
                        s.reviewOptText,
                        isCorrect && { color: '#22C55E', fontWeight: '700' },
                        isUser && !isCorrect && { color: '#EF4444', fontWeight: '700' },
                      ]}>
                        {O}. {q[`option_${opt}`]} {isCorrect ? '✓' : isUser && !isCorrect ? '✗' : ''}
                      </Text>
                    </View>
                  );
                })}
                {q.explanation ? <Text style={s.explanation}>💡 {q.explanation}</Text> : null}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  /* ── Solve ── */
  const answered = Object.keys(answers).length;
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => {
          Alert.alert('Leave?', 'Progress will be lost.', [
            { text: 'Stay', style: 'cancel' },
            { text: 'Leave', style: 'destructive', onPress: () => navigation.goBack() },
          ]);
        }}>
          <Text style={s.back}>✕ Exit</Text>
        </TouchableOpacity>
        <Text style={s.navTitle} numberOfLines={1}>{paper?.title || title}</Text>
        <Text style={s.progress}>{answered}/{questions.length}</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {questions.map((q, i) => (
          <View key={q.id} style={s.qCard}>
            <Text style={s.qNum}>Question {i + 1}</Text>
            <Text style={s.qText}>{q.question_text}</Text>
            {OPTIONS.filter(o => q[`option_${o}`]).map(opt => {
              const O = opt.toUpperCase();
              const selected = answers[q.id]?.toUpperCase() === O;
              return (
                <TouchableOpacity key={opt} style={[s.option, selected && s.optionSelected]}
                  onPress={() => setAnswers(a => ({ ...a, [q.id]: O }))}>
                  <View style={[s.optLabel, selected && s.optLabelSelected]}>
                    <Text style={[s.optLabelText, selected && { color: '#fff' }]}>{O}</Text>
                  </View>
                  <Text style={[s.optText, selected && { color: colors.text }]}>{q[`option_${opt}`]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        <TouchableOpacity style={[s.btnSuccess, submitting && s.btnDisabled]} disabled={submitting} onPress={handleSubmit}>
          {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Submit Paper</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.primary, fontSize: 14, fontWeight: '600', width: 60 },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  progress: { width: 60, textAlign: 'right', fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  scroll: { padding: spacing.lg, gap: 16, paddingBottom: 40 },
  resultCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 36, alignItems: 'center', gap: 14, width: '100%', borderWidth: 1, borderColor: colors.border },
  resultEmoji: { fontSize: 52 },
  resultScore: { fontSize: 52, fontWeight: '800' },
  resultSub: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  qCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 14 },
  qNum: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  qText: { fontSize: 16, fontWeight: '500', color: colors.text, lineHeight: 26 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.bgElevated },
  optionSelected: { borderColor: colors.primary, backgroundColor: 'rgba(108,71,255,0.1)' },
  optLabel: { width: 32, height: 32, borderRadius: 9, backgroundColor: 'rgba(108,71,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  optLabelSelected: { backgroundColor: colors.primary },
  optLabelText: { fontSize: 13, fontWeight: '800', color: '#8B6FFF' },
  optText: { flex: 1, fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  reviewCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1.5, padding: spacing.md, gap: 10 },
  reviewQText: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 22 },
  reviewOpt: { backgroundColor: colors.bgElevated, borderRadius: radius.sm, padding: 10 },
  reviewOptCorrect: { backgroundColor: 'rgba(34,197,94,0.12)' },
  reviewOptWrong: { backgroundColor: 'rgba(239,68,68,0.12)' },
  reviewOptText: { fontSize: 13, color: colors.textMuted },
  explanation: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  btnPrimary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', width: '100%' },
  btnSuccess: { backgroundColor: '#22C55E', borderRadius: radius.md, paddingVertical: 16, alignItems: 'center' },
  btnOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', width: '100%' },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
