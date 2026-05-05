import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  Alert, ActivityIndicator, BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { startTest, submitTest } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function TestScreen({ route, navigation }) {
  const { testId } = route.params;
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await startTest(testId);
        setTest(data.test);
        const secs = (data.test.timeLimitMinutes || 30) * 60;
        setTimeLeft(secs);
        setLoading(false);
      } catch (err) {
        Alert.alert('Error', 'Failed to start test');
        navigation.goBack();
      }
    };
    init();

    // Prevent back navigation
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert('Exit Test?', 'Your progress will be submitted.', [
        { text: 'Stay', style: 'cancel' },
        { text: 'Submit & Exit', onPress: handleSubmit },
      ]);
      return true;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (timeLeft <= 0 || loading) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          Alert.alert("Time's Up!", 'Auto-submitting your test.', [{ text: 'OK', onPress: handleSubmit }]);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [loading]);

  const handleSubmit = async () => {
    if (submitting) return;
    clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      await submitTest(testId, answers);
      navigation.replace('Result', { testId });
    } catch (err) {
      Alert.alert('Error', 'Failed to submit test');
      setSubmitting(false);
    }
  };

  const confirmSubmit = () => {
    const answered = Object.keys(answers).length;
    const total = test?.questions?.length || 0;
    Alert.alert(
      'Submit Test?',
      `Answered ${answered}/${total} questions.${answered < total ? `\n${total - answered} unanswered.` : ''}`,
      [
        { text: 'Continue', style: 'cancel' },
        { text: 'Submit', style: 'default', onPress: handleSubmit },
      ]
    );
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!test) return null;

  const question = test.questions[currentIdx];
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const isTimeCritical = timeLeft < 120;
  const OPTIONS = ['A', 'B', 'C', 'D'];
  const optLabels = { A: question.option_a, B: question.option_b, C: question.option_c, D: question.option_d };
  const answeredCount = Object.keys(answers).length;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle} numberOfLines={1}>Q{currentIdx + 1}/{test.questions.length}</Text>
          <Text style={styles.headerSub}>{answeredCount} answered</Text>
        </View>
        <View style={[styles.timer, isTimeCritical && styles.timerDanger]}>
          <Text style={[styles.timerText, isTimeCritical && { color: colors.danger }]}>
            ⏱ {String(mins).padStart(2,'0')}:{String(secs).padStart(2,'0')}
          </Text>
        </View>
        <TouchableOpacity style={styles.submitBtn} onPress={confirmSubmit} disabled={submitting}>
          <Text style={styles.submitBtnText}>Submit</Text>
        </TouchableOpacity>
      </View>

      {/* Progress */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(answeredCount / test.questions.length) * 100}%` }]} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {/* Question */}
        <Text style={styles.questionText}>{question.question_text}</Text>

        {/* Options */}
        {OPTIONS.map(opt => {
          const selected = answers[question.question_id] === opt;
          return (
            <TouchableOpacity
              key={opt}
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => setAnswers(a => ({ ...a, [question.question_id]: opt }))}
            >
              <View style={[styles.optLabel, selected && styles.optLabelSelected]}>
                <Text style={[styles.optLabelText, selected && { color: 'white' }]}>{opt}</Text>
              </View>
              <Text style={styles.optText}>{optLabels[opt]}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Navigation */}
      <View style={styles.nav}>
        <TouchableOpacity
          style={[styles.navBtn, currentIdx === 0 && styles.navBtnDisabled]}
          disabled={currentIdx === 0}
          onPress={() => setCurrentIdx(i => i - 1)}
        >
          <Text style={styles.navBtnText}>← Prev</Text>
        </TouchableOpacity>
        {currentIdx < test.questions.length - 1 ? (
          <TouchableOpacity style={[styles.navBtn, styles.navBtnPrimary]} onPress={() => setCurrentIdx(i => i + 1)}>
            <Text style={[styles.navBtnText, { color: 'white' }]}>Next →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.navBtn, styles.navBtnSuccess]} onPress={confirmSubmit}>
            <Text style={[styles.navBtnText, { color: 'white' }]}>Finish ✓</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, backgroundColor: colors.bgCard, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  headerTitle: { fontWeight: '700', color: colors.text, fontSize: 16 },
  headerSub: { fontSize: 12, color: colors.textMuted },
  timer: { backgroundColor: colors.bgElevated, borderRadius: 100, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border },
  timerDanger: { backgroundColor: 'rgba(239,68,68,0.15)', borderColor: colors.danger },
  timerText: { fontWeight: '700', fontSize: 15, color: colors.text },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 8, paddingHorizontal: 14 },
  submitBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  progressBar: { height: 3, backgroundColor: colors.border },
  progressFill: { height: '100%', backgroundColor: colors.primary },
  body: { flex: 1 },
  bodyContent: { padding: spacing.lg, gap: 14 },
  questionText: { fontSize: 17, color: colors.text, lineHeight: 26, fontWeight: '500', marginBottom: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border },
  optionSelected: { borderColor: colors.primary, backgroundColor: 'rgba(108,71,255,0.1)' },
  optLabel: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
  optLabelSelected: { backgroundColor: colors.primary },
  optLabelText: { fontWeight: '700', color: colors.textMuted },
  optText: { flex: 1, fontSize: 15, color: colors.text },
  nav: { flexDirection: 'row', gap: 12, padding: spacing.md, backgroundColor: colors.bgCard, borderTopWidth: 1, borderTopColor: colors.border },
  navBtn: { flex: 1, padding: 14, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  navBtnDisabled: { opacity: 0.4 },
  navBtnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  navBtnSuccess: { backgroundColor: colors.success, borderColor: colors.success },
  navBtnText: { fontWeight: '700', color: colors.text },
});
