import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { startPaperAttempt, submitPaperAttempt, getPaperById, saveAnswerExplanation, raiseDispute } from '../utils/api';
import api from '../utils/api';

export default function PeerPaperSolveScreen({ route, navigation }) {
  const { paperId, assignmentId, title, revisionId } = route.params;
  const [phase, setPhase] = useState('loading');
  const [attemptId, setAttemptId] = useState(null);
  const [paper, setPaper] = useState(null);
  const [answers, setAnswers] = useState({});
  const [userExplanations, setUserExplanations] = useState({});
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [savingExplanation, setSavingExplanation] = useState(false);
  const [disputeFor, setDisputeFor] = useState(null); // { questionId, questionText, options }
  const [disputeOpt, setDisputeOpt] = useState('a');
  const [disputeReason, setDisputeReason] = useState('');
  const [submittingDispute, setSubmittingDispute] = useState(false);
  const [raisedDisputes, setRaisedDisputes] = useState(new Set());
  const timerRef = useRef(null);
  const explSaveTimer = useRef({});

  useEffect(() => {
    const init = async () => {
      try {
        let aId = assignmentId;
        if (revisionId) {
          const { data } = await api.post(`/revision/${revisionId}/start`);
          aId = data.assignment_id;
        }
        const { data: startData } = await startPaperAttempt(aId);
        setAttemptId(startData.attempt_id);
        const { data: paperData } = await getPaperById(paperId);
        setPaper(paperData.paper);
        setPhase('solving');
      } catch (e) {
        Alert.alert('Error', e.response?.data?.message || 'Failed to start', [{ text: 'OK', onPress: () => navigation.goBack() }]);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (phase === 'solving') {
      timerRef.current = setInterval(() => setElapsed((t) => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const handleSelectOption = (questionId, opt) => {
    setAnswers((prev) => ({ ...prev, [questionId]: opt }));
  };

  const handleExplanationChange = (questionId, text) => {
    setUserExplanations((prev) => ({ ...prev, [questionId]: text }));

    // Debounce save — 1.5s after user stops typing
    if (explSaveTimer.current[questionId]) {
      clearTimeout(explSaveTimer.current[questionId]);
    }
    explSaveTimer.current[questionId] = setTimeout(async () => {
      if (!text.trim() || !attemptId) return;
      try {
        setSavingExplanation(true);
        await saveAnswerExplanation(attemptId, questionId, text.trim());
      } catch {
        // Silent — not critical if save fails mid-session
      } finally {
        setSavingExplanation(false);
      }
    }, 1500);
  };

  const handleSubmit = async () => {
    clearInterval(timerRef.current);
    // Flush any pending explanation saves
    Object.values(explSaveTimer.current).forEach(clearTimeout);

    // Save all typed explanations before submitting
    const explEntries = Object.entries(userExplanations).filter(([, v]) => v.trim());
    for (const [qid, expl] of explEntries) {
      await saveAnswerExplanation(attemptId, parseInt(qid), expl.trim()).catch(() => {});
    }

    const ansArray = Object.entries(answers).map(([qid, answer]) => ({ question_id: parseInt(qid), answer }));
    try {
      const { data } = await submitPaperAttempt(attemptId, ansArray);
      if (revisionId) {
        await api.post(`/revision/${revisionId}/complete`).catch(() => {});
      }
      setResult(data.result);
      setPhase('result');
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Submission failed');
    }
  };

  if (phase === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={{ color: colors.textMuted, marginTop: 12 }}>Loading paper...</Text>
      </View>
    );
  }

  const submitDisputeHandler = async () => {
    if (!disputeFor) return;
    setSubmittingDispute(true);
    try {
      await raiseDispute(disputeFor.questionId, disputeOpt, disputeReason.trim());
      setRaisedDisputes((prev) => new Set([...prev, disputeFor.questionId]));
      setDisputeFor(null);
      setDisputeReason('');
      Alert.alert('Dispute Raised', 'Your dispute has been submitted to the paper creator for review.');
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to raise dispute');
    } finally {
      setSubmittingDispute(false);
    }
  };

  if (phase === 'result') {
    const pct = result.score;
    return (
      <SafeAreaView style={s.safe} edges={['bottom']}>
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 16 }}>
          <View style={s.resultCard}>
            <View style={s.scoreCircle}>
              <Text style={s.scorePct}>{pct.toFixed(0)}%</Text>
              <Text style={s.scoreLabel}>Score</Text>
            </View>
            <Text style={s.resultTitle}>
              {pct >= 80 ? '🎉 Excellent!' : pct >= 60 ? '👍 Good job!' : '💪 Keep practicing!'}
            </Text>
            <View style={s.statsRow}>
              <View style={s.statBox}><Text style={[s.statNum, { color: '#22CC6C' }]}>{result.correct}</Text><Text style={s.statLbl}>Correct</Text></View>
              <View style={s.statBox}><Text style={[s.statNum, { color: colors.danger }]}>{result.incorrect}</Text><Text style={s.statLbl}>Wrong</Text></View>
              <View style={s.statBox}><Text style={s.statNum}>{result.total}</Text><Text style={s.statLbl}>Total</Text></View>
            </View>
          </View>

          <Text style={s.reviewTitle}>Answer Review</Text>
          {result.answers?.map((a) => (
            <View key={a.question_id} style={[s.reviewCard, { borderColor: a.is_correct ? '#22CC6C44' : '#FF4D4F44', backgroundColor: a.is_correct ? '#22CC6C0D' : '#FF4D4F0D' }]}>
              <Text style={[s.reviewMark, { color: a.is_correct ? '#22CC6C' : '#FF4D4F' }]}>{a.is_correct ? '✓' : '✗'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.reviewQ}>{a.question_text}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  Your: <Text style={{ fontWeight: '700', color: a.is_correct ? '#22CC6C' : '#FF4D4F' }}>{a.user_answer ? a.user_answer.toUpperCase() : 'Skipped'}</Text>
                  {!a.is_correct && <Text style={{ color: '#22CC6C' }}>  Correct: {a.correct_option.toUpperCase()}</Text>}
                </Text>
                {a.explanation ? <Text style={s.explanation}><Text style={{ fontWeight: '700' }}>Official: </Text>{a.explanation}</Text> : null}
                {a.user_explanation ? (
                  <View style={s.userExplBox}>
                    <Text style={s.userExplLabel}>Your note:</Text>
                    <Text style={s.userExplText}>{a.user_explanation}</Text>
                  </View>
                ) : null}
                {!a.is_correct && (
                  raisedDisputes.has(a.question_id)
                    ? <Text style={s.disputedTag}>Disputed ✓</Text>
                    : (
                      <TouchableOpacity
                        style={s.disputeBtn}
                        onPress={() => {
                          setDisputeFor({ questionId: a.question_id, questionText: a.question_text, options: { a: a.option_a, b: a.option_b, c: a.option_c, d: a.option_d } });
                          setDisputeOpt('a');
                          setDisputeReason('');
                        }}
                      >
                        <Text style={s.disputeBtnText}>Dispute Answer</Text>
                      </TouchableOpacity>
                    )
                )}
              </View>
            </View>
          ))}

          <TouchableOpacity style={s.doneBtn} onPress={() => navigation.navigate('Main')}>
            <Text style={s.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Dispute Modal */}
        <Modal visible={!!disputeFor} animationType="slide" transparent onRequestClose={() => setDisputeFor(null)}>
          <View style={s.disputeOverlay}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%' }}>
              <View style={s.disputeSheet}>
                <Text style={s.disputeTitle}>Raise a Dispute</Text>
                <Text style={s.disputeQ} numberOfLines={3}>{disputeFor?.questionText}</Text>
                <Text style={s.disputeLabel}>Which option is correct?</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                  {['a', 'b', 'c', 'd'].map((opt) => (
                    disputeFor?.options?.[opt] ? (
                      <TouchableOpacity
                        key={opt}
                        style={[s.disputeOptBtn, disputeOpt === opt && s.disputeOptBtnActive]}
                        onPress={() => setDisputeOpt(opt)}
                      >
                        <Text style={[s.disputeOptText, disputeOpt === opt && { color: '#fff' }]}>{opt.toUpperCase()}</Text>
                      </TouchableOpacity>
                    ) : null
                  ))}
                </View>
                <Text style={s.disputeLabel}>Reason (optional)</Text>
                <TextInput
                  style={s.disputeInput}
                  placeholder="Explain why you think the answer is different..."
                  placeholderTextColor={colors.textMuted}
                  value={disputeReason}
                  onChangeText={setDisputeReason}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                  <TouchableOpacity style={[s.navBtn, { flex: 1 }]} onPress={() => setDisputeFor(null)}>
                    <Text style={[s.navBtnText, { textAlign: 'center' }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.navBtnPrimary, { flex: 1, alignItems: 'center' }]} onPress={submitDisputeHandler} disabled={submittingDispute}>
                    {submittingDispute
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={s.navBtnPrimaryText}>Submit Dispute</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  const q = paper?.questions?.[current];
  if (!q) return null;
  const total = paper.questions.length;
  const answered = Object.keys(answers).length;
  const selectedOpt = answers[q.id];
  const currentExpl = userExplanations[q.id] || '';

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      {/* Top bar */}
      <View style={s.topBar}>
        <Text style={s.paperTitle} numberOfLines={1}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {savingExplanation && <Text style={{ fontSize: 10, color: colors.textMuted }}>saving…</Text>}
          <Text style={s.timerText}>{fmt(elapsed)}</Text>
        </View>
      </View>

      {/* Progress dots */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dotsScroll} contentContainerStyle={s.dots}>
        {paper.questions.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => setCurrent(i)} style={[s.dot, { backgroundColor: answers[paper.questions[i].id] ? colors.primary : i === current ? colors.primary + '44' : colors.bgElevated, borderColor: i === current ? colors.primary : colors.border }]}>
            <Text style={[s.dotText, answers[paper.questions[i].id] && { color: '#fff' }]}>{i + 1}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.md, flexGrow: 1 }}>
          <Text style={s.qCount}>Question {current + 1} of {total}</Text>
          <Text style={s.qText}>{q.question_text}</Text>

          {['a', 'b', 'c', 'd'].map((opt) => {
            const val = q[`option_${opt}`];
            if (!val) return null;
            const selected = selectedOpt === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[s.optBtn, selected && s.optBtnSelected]}
                onPress={() => handleSelectOption(q.id, opt)}
              >
                <View style={[s.optCircle, selected && s.optCircleSelected]}>
                  <Text style={[s.optCircleText, selected && { color: '#fff' }]}>{opt.toUpperCase()}</Text>
                </View>
                <Text style={[s.optText, selected && { color: colors.primaryLight }]}>{val}</Text>
              </TouchableOpacity>
            );
          })}

          {/* Explanation input — shown after selecting an option */}
          {selectedOpt && (
            <View style={s.explContainer}>
              <Text style={s.explLabel}>Your explanation (optional)</Text>
              <TextInput
                style={s.explInput}
                placeholder="Why did you choose this answer? Add your notes…"
                placeholderTextColor={colors.textMuted}
                value={currentExpl}
                onChangeText={(text) => handleExplanationChange(q.id, text)}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Nav row */}
      <View style={s.navRow}>
        <TouchableOpacity onPress={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} style={[s.navBtn, current === 0 && { opacity: 0.4 }]}>
          <Text style={s.navBtnText}>← Prev</Text>
        </TouchableOpacity>
        <Text style={s.answeredText}>{answered}/{total}</Text>
        {current < total - 1 ? (
          <TouchableOpacity onPress={() => setCurrent((c) => Math.min(total - 1, c + 1))} style={s.navBtnPrimary}>
            <Text style={s.navBtnPrimaryText}>Next →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleSubmit} style={s.navBtnPrimary}>
            <Text style={s.navBtnPrimaryText}>Submit</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, paddingBottom: 8 },
  paperTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  timerText: { fontFamily: 'monospace', fontSize: 22, fontWeight: '800', color: colors.primary },
  dotsScroll: { maxHeight: 48, borderBottomWidth: 1, borderColor: colors.border },
  dots: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, gap: 6, paddingVertical: 8 },
  dot: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  qCount: { fontSize: 12, color: colors.textMuted, fontWeight: '600', marginBottom: 12, textTransform: 'uppercase' },
  qText: { fontSize: 18, fontWeight: '600', color: colors.text, lineHeight: 26, marginBottom: 24 },
  optBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: colors.bgCard, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  optBtnSelected: { borderColor: colors.primary, backgroundColor: colors.primary + '1A' },
  optCircle: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
  optCircleSelected: { backgroundColor: colors.primary },
  optCircleText: { fontWeight: '800', fontSize: 13, color: colors.textMuted },
  optText: { flex: 1, fontSize: 15, color: colors.text },
  explContainer: { marginTop: 8, marginBottom: 8 },
  explLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase' },
  explInput: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 14, color: colors.text, minHeight: 80 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  navBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  navBtnText: { color: colors.text, fontWeight: '600' },
  navBtnPrimary: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: radius.md, backgroundColor: colors.primary },
  navBtnPrimaryText: { color: '#fff', fontWeight: '700' },
  answeredText: { fontSize: 13, color: colors.textMuted },
  resultCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  scoreCircle: { width: 110, height: 110, borderRadius: 55, borderWidth: 4, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  scorePct: { fontSize: 32, fontWeight: '800', color: colors.primary },
  scoreLabel: { fontSize: 12, color: colors.textMuted },
  resultTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 20 },
  statsRow: { flexDirection: 'row', gap: 24 },
  statBox: { alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '800', color: colors.text },
  statLbl: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  reviewTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  reviewCard: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  reviewMark: { fontSize: 18, fontWeight: '800', width: 22 },
  reviewQ: { fontSize: 14, fontWeight: '600', color: colors.text },
  explanation: { fontSize: 12, color: colors.textMuted, marginTop: 6, lineHeight: 16 },
  userExplBox: { marginTop: 6, padding: 8, backgroundColor: colors.bgElevated, borderRadius: radius.sm, borderLeftWidth: 3, borderLeftColor: colors.primary },
  userExplLabel: { fontSize: 10, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', marginBottom: 2 },
  userExplText: { fontSize: 12, color: colors.text, lineHeight: 16 },
  doneBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  disputeBtn: { marginTop: 8, alignSelf: 'flex-start', paddingVertical: 5, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#F59E0B' },
  disputeBtnText: { fontSize: 11, fontWeight: '700', color: '#F59E0B' },
  disputedTag: { marginTop: 8, fontSize: 11, fontWeight: '700', color: '#F59E0B' },
  disputeOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', alignItems: 'center' },
  disputeSheet: { width: '100%', backgroundColor: colors.bgCard, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.md, gap: 10 },
  disputeTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  disputeQ: { fontSize: 13, color: colors.textMuted, lineHeight: 18 },
  disputeLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' },
  disputeOptBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.bg },
  disputeOptBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  disputeOptText: { fontWeight: '800', fontSize: 14, color: colors.textMuted },
  disputeInput: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 14, color: colors.text, minHeight: 80 },
});
