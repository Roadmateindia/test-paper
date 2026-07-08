import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ScrollView, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, radius } from '../utils/theme';
import { getAssignedPapers, getCreatedPapers, getGroups, createPeerPaper } from '../utils/api';

const TABS = ['Assigned', 'Created', 'New Paper'];

function emptyQ() {
  return { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'a', explanation: '' };
}

export default function PeerPapersScreen({ route, navigation }) {
  const pref = route?.params || {};
  const [tab, setTab] = useState(pref.createMode ? 'New Paper' : 'Assigned');
  const [assigned, setAssigned] = useState([]);
  const [created, setCreated] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    group_id: '',
    title: pref.log?.topic ? `${pref.log.topic} - Peer Paper` : '',
    topic: pref.log?.topic || '',
    study_log_id: pref.log?.id || '',
  });
  const [questions, setQuestions] = useState([emptyQ()]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      Promise.all([
        getAssignedPapers().then(({ data }) => setAssigned(data.papers)).catch(() => {}),
        getCreatedPapers().then(({ data }) => setCreated(data.papers)).catch(() => {}),
        getGroups().then(({ data }) => {
          setGroups(data.groups);
          setForm((f) => f.group_id ? f : { ...f, group_id: String(data.groups[0]?.id || '') });
        }).catch(() => {}),
      ]).finally(() => setLoading(false));
    }, [])
  );

  const addQ = () => setQuestions((q) => [...q, emptyQ()]);
  const removeQ = (i) => setQuestions((q) => q.filter((_, idx) => idx !== i));
  const updateQ = (i, field, val) => setQuestions((q) => q.map((qq, idx) => idx === i ? { ...qq, [field]: val } : qq));

  const handleCreate = async () => {
    if (!form.group_id) return Alert.alert('Required', 'Select a group');
    if (!form.topic.trim()) return Alert.alert('Required', 'Topic required');
    if (!form.title.trim()) return Alert.alert('Required', 'Title required');
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim() || !q.option_a.trim() || !q.option_b.trim()) {
        return Alert.alert('Incomplete', `Question ${i + 1}: text and options A/B required`);
      }
    }
    setSubmitting(true);
    try {
      await createPeerPaper({
        group_id: parseInt(form.group_id),
        study_log_id: form.study_log_id ? parseInt(form.study_log_id) : undefined,
        title: form.title,
        topic: form.topic,
        questions,
      });
      Alert.alert('Published!', 'Paper created and assigned to all group members');
      setTab('Created');
      getCreatedPapers().then(({ data }) => setCreated(data.papers)).catch(() => {});
      setQuestions([emptyQ()]);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to create paper');
    } finally { setSubmitting(false); }
  };

  const statusColor = { pending: '#FFD700', in_progress: colors.primary, completed: '#22CC6C' };

  const AssignedList = () => (
    assigned.length === 0 ? <Text style={s.emptyText}>No papers assigned yet</Text> :
    assigned.map((p) => (
      <View key={p.assignment_id} style={s.paperCard}>
        <Text style={s.paperTitle} numberOfLines={2}>{p.title}</Text>
        <Text style={s.paperMeta}>by {p.creator_name} · {p.group_name} · {p.question_count}Q</Text>
        <Text style={s.paperMeta}>Due: {p.due_date}</Text>
        <View style={s.paperBottom}>
          <View style={[s.statusBadge, { backgroundColor: statusColor[p.status] + '22' }]}>
            <Text style={[s.statusText, { color: statusColor[p.status] }]}>{p.status.replace('_', ' ')}</Text>
          </View>
          {p.status !== 'completed' ? (
            <TouchableOpacity
              style={s.solveBtn}
              onPress={() => navigation.navigate('PeerPaperSolve', { paperId: p.paper_id, assignmentId: p.assignment_id, title: p.title })}
            >
              <Text style={s.solveBtnText}>Solve →</Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.scoreText}>{parseFloat(p.score).toFixed(0)}%</Text>
          )}
        </View>
      </View>
    ))
  );

  const CreatedList = () => (
    created.length === 0 ? <Text style={s.emptyText}>No papers created yet</Text> :
    created.map((p) => (
      <View key={p.id} style={s.paperCard}>
        <Text style={s.paperTitle} numberOfLines={2}>{p.title}</Text>
        <Text style={s.paperMeta}>{p.group_name} · {p.question_count}Q</Text>
        <Text style={s.paperMeta}>Solved: {p.completed_count}/{p.assigned_count}</Text>
      </View>
    ))
  );

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Peer Papers</Text>
      </View>
      <View style={s.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>{t}</Text>
            {t === 'Assigned' && assigned.filter((p) => p.status === 'pending').length > 0 && (
              <View style={s.tabBadge}><Text style={s.tabBadgeText}>{assigned.filter((p) => p.status === 'pending').length}</Text></View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 10 }} keyboardShouldPersistTaps="handled">
          {tab === 'Assigned' && <AssignedList />}
          {tab === 'Created' && <CreatedList />}
          {tab === 'New Paper' && (
            <View style={{ gap: 12 }}>
              <Text style={s.fieldLabel}>Group *</Text>
              <View style={s.groupPicker}>
                {groups.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={[s.groupOption, form.group_id === String(g.id) && s.groupOptionActive]}
                    onPress={() => setForm({ ...form, group_id: String(g.id) })}
                  >
                    <Text style={[s.groupOptionText, form.group_id === String(g.id) && { color: colors.primary, fontWeight: '700' }]}>{g.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.fieldLabel}>Topic *</Text>
              <TextInput style={s.input} placeholder="e.g. Indian Constitution" placeholderTextColor={colors.textMuted} value={form.topic} onChangeText={(t) => setForm({ ...form, topic: t })} />

              <Text style={s.fieldLabel}>Paper Title *</Text>
              <TextInput style={s.input} placeholder="e.g. Constitution - Fundamental Rights Quiz" placeholderTextColor={colors.textMuted} value={form.title} onChangeText={(t) => setForm({ ...form, title: t })} />

              <View style={s.qHeader}>
                <Text style={s.qHeaderText}>Questions ({questions.length})</Text>
                <TouchableOpacity onPress={addQ} style={s.addQBtn}><Text style={s.addQBtnText}>+ Add</Text></TouchableOpacity>
              </View>

              {questions.map((q, i) => (
                <View key={i} style={s.qCard}>
                  <View style={s.qTop}>
                    <Text style={s.qNum}>Q{i + 1}</Text>
                    {questions.length > 1 && (
                      <TouchableOpacity onPress={() => removeQ(i)}><Text style={{ color: colors.danger, fontSize: 12 }}>Remove</Text></TouchableOpacity>
                    )}
                  </View>
                  <TextInput style={[s.input, { minHeight: 60, marginBottom: 8 }]} placeholder="Question text..." placeholderTextColor={colors.textMuted} value={q.question_text} onChangeText={(t) => updateQ(i, 'question_text', t)} multiline />
                  {['a', 'b', 'c', 'd'].map((opt) => (
                    <View key={opt} style={s.optRow}>
                      <TouchableOpacity
                        style={[s.optLabel, q.correct_option === opt && s.optLabelActive]}
                        onPress={() => updateQ(i, 'correct_option', opt)}
                      >
                        <Text style={[s.optLabelText, q.correct_option === opt && { color: '#fff' }]}>{opt.toUpperCase()}</Text>
                      </TouchableOpacity>
                      <TextInput
                        style={[s.input, { flex: 1, marginBottom: 0 }]}
                        placeholder={`Option ${opt.toUpperCase()}${opt === 'a' || opt === 'b' ? ' *' : ''}`}
                        placeholderTextColor={colors.textMuted}
                        value={q[`option_${opt}`] || ''}
                        onChangeText={(t) => updateQ(i, `option_${opt}`, t)}
                      />
                    </View>
                  ))}
                  <TextInput style={[s.input, { marginTop: 6 }]} placeholder="Explanation (optional)" placeholderTextColor={colors.textMuted} value={q.explanation} onChangeText={(t) => updateQ(i, 'explanation', t)} />
                </View>
              ))}

              <TouchableOpacity style={s.submitBtn} onPress={handleCreate} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.submitBtnText}>Publish & Assign to Group</Text>}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.md, paddingBottom: 8 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border, marginHorizontal: spacing.md },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 4 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: colors.primary },
  tabBadge: { backgroundColor: colors.danger, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tabBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  paperCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  paperTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  paperMeta: { fontSize: 12, color: colors.textMuted, marginBottom: 2 },
  paperBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  statusBadge: { paddingVertical: 3, paddingHorizontal: 10, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  solveBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 16 },
  solveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  scoreText: { color: '#22CC6C', fontWeight: '700', fontSize: 16 },
  emptyText: { color: colors.textMuted, textAlign: 'center', padding: 40 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 11, color: colors.text, fontSize: 14, marginBottom: 4 },
  groupPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  groupOption: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  groupOptionActive: { borderColor: colors.primary, backgroundColor: colors.primary + '22' },
  groupOptionText: { fontSize: 13, color: colors.textMuted },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qHeaderText: { fontSize: 16, fontWeight: '700', color: colors.text },
  addQBtn: { backgroundColor: colors.primary + '33', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  addQBtnText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  qCard: { backgroundColor: colors.bgElevated, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.border },
  qTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  qNum: { fontSize: 14, fontWeight: '800', color: colors.primary },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  optLabel: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  optLabelActive: { backgroundColor: '#22CC6C', borderColor: '#22CC6C' },
  optLabelText: { fontWeight: '800', fontSize: 13, color: colors.text },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
