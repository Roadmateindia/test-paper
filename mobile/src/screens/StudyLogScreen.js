import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, FlatList,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { getGroups, createStudyLog, getStudyLogs, getSubjects } from '../utils/api';
import useAuthStore from '../store/authStore';

export default function StudyLogScreen({ route, navigation }) {
  const prefill = route?.params || {};
  const { user } = useAuthStore();
  const [groups, setGroups] = useState([]);
  const [logs, setLogs] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    topic: '',
    subject: '',
    subject_id: '',
    category_id: '',
    study_date: new Date().toISOString().slice(0, 10),
    notes: '',
    time_spent_minutes: '',
    group_id: prefill.group_id ? String(prefill.group_id) : '',
  });

  useEffect(() => {
    const catId = user?.category?.id || user?.categoryId;
    if (catId) {
      setForm((f) => ({ ...f, category_id: catId }));
      getSubjects(catId).then(({ data }) => setSubjects(data.subjects || [])).catch(() => {});
    }
    Promise.all([
      getGroups().then(({ data }) => setGroups(data.groups)).catch(() => {}),
      getStudyLogs().then(({ data }) => setLogs(data.logs)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    if (!form.topic.trim()) return Alert.alert('Required', 'Topic is required');
    setSubmitting(true);
    try {
      const payload = {
        topic: form.topic.trim(),
        subject: form.subject.trim() || undefined,
        subject_id: form.subject_id || undefined,
        category_id: form.category_id || undefined,
        study_date: form.study_date,
        notes: form.notes.trim() || undefined,
        time_spent_minutes: form.time_spent_minutes ? parseInt(form.time_spent_minutes) : 0,
        group_id: form.group_id ? parseInt(form.group_id) : undefined,
      };
      const { data } = await createStudyLog(payload);
      setLogs((prev) => [{ ...data.log, has_paper: 0, group_name: groups.find((g) => String(g.id) === form.group_id)?.name }, ...prev]);
      setForm((f) => ({ ...f, topic: '', subject: '', subject_id: '', notes: '', time_spent_minutes: '' }));
      Alert.alert('Logged!', `"${data.log.topic}" logged.\n\nRevision paper will auto-generate in 7 minutes and be assigned to you and your group!`, [
        { text: 'OK' },
        form.group_id ? { text: 'Create Peer Paper Now', onPress: () => navigation.navigate('Papers', { createMode: true, log: data.log }) } : null,
      ].filter(Boolean));
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Failed to log study');
    } finally { setSubmitting(false); }
  };

  const selectedGroup = groups.find((g) => String(g.id) === form.group_id);

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={s.pageTitle}>Log Today's Study</Text>
          <Text style={s.pageSub}>Track topics • Auto-schedules 7d, 30d & 90d revision</Text>
        </View>

        {/* Form Card */}
        <View style={s.card}>
          <Text style={s.fieldLabel}>Topic *</Text>
          <TextInput
            style={s.input}
            placeholder="e.g. Indian Constitution, Rajasthan History"
            placeholderTextColor={colors.textMuted}
            value={form.topic}
            onChangeText={(t) => setForm({ ...form, topic: t })}
          />

          <Text style={s.fieldLabel}>
            Subject {form.subject_id ? <Text style={{ color: '#22CC6C', fontSize: 11 }}>✓ linked to question bank</Text> : <Text style={{ color: colors.textMuted, fontSize: 11 }}>(select for auto revision papers)</Text>}
          </Text>
          {subjects.length > 0 ? (
            <View style={s.subjectPicker}>
              <TouchableOpacity
                style={[s.subjectChip, !form.subject_id && s.subjectChipActive]}
                onPress={() => setForm((f) => ({ ...f, subject_id: '', subject: '' }))}
              >
                <Text style={[s.subjectChipText, !form.subject_id && { color: colors.primary, fontWeight: '700' }]}>None</Text>
              </TouchableOpacity>
              {subjects.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  style={[s.subjectChip, form.subject_id === sub.id && s.subjectChipActive]}
                  onPress={() => setForm((f) => ({ ...f, subject_id: sub.id, subject: sub.name }))}
                >
                  <Text style={[s.subjectChipText, form.subject_id === sub.id && { color: colors.primary, fontWeight: '700' }]} numberOfLines={1}>{sub.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <TextInput
              style={s.input}
              placeholder="e.g. Polity, History"
              placeholderTextColor={colors.textMuted}
              value={form.subject}
              onChangeText={(t) => setForm({ ...form, subject: t })}
            />
          )}

          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Study Date</Text>
              <TextInput
                style={s.input}
                value={form.study_date}
                onChangeText={(t) => setForm({ ...form, study_date: t })}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={{ width: 100, marginLeft: 10 }}>
              <Text style={s.fieldLabel}>Minutes</Text>
              <TextInput
                style={s.input}
                keyboardType="numeric"
                placeholder="60"
                placeholderTextColor={colors.textMuted}
                value={form.time_spent_minutes}
                onChangeText={(t) => setForm({ ...form, time_spent_minutes: t })}
              />
            </View>
          </View>

          <Text style={s.fieldLabel}>Study Group</Text>
          <View style={s.groupPicker}>
            <TouchableOpacity
              style={[s.groupOption, !form.group_id && s.groupOptionActive]}
              onPress={() => setForm({ ...form, group_id: '' })}
            >
              <Text style={[s.groupOptionText, !form.group_id && s.groupOptionTextActive]}>Personal</Text>
            </TouchableOpacity>
            {groups.map((g) => (
              <TouchableOpacity
                key={g.id}
                style={[s.groupOption, form.group_id === String(g.id) && s.groupOptionActive]}
                onPress={() => setForm({ ...form, group_id: String(g.id) })}
              >
                <Text style={[s.groupOptionText, form.group_id === String(g.id) && s.groupOptionTextActive]} numberOfLines={1}>{g.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.fieldLabel}>Notes (optional)</Text>
          <TextInput
            style={[s.input, { minHeight: 60 }]}
            placeholder="Key points from today's study..."
            placeholderTextColor={colors.textMuted}
            value={form.notes}
            onChangeText={(t) => setForm({ ...form, notes: t })}
            multiline
          />

          <TouchableOpacity style={s.submitBtn} onPress={handleSubmit} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.submitBtnText}>✓ Log Study</Text>}
          </TouchableOpacity>
        </View>

        {/* History */}
        <Text style={s.sectionTitle}>Study History</Text>
        {loading ? <ActivityIndicator color={colors.primary} /> :
         logs.length === 0 ? <Text style={s.emptyText}>No logs yet. Start logging above!</Text> :
         logs.map((log) => (
          <View key={log.id} style={s.logCard}>
            <View style={s.dateBadge}>
              <Text style={s.dateText}>
                {new Date(log.study_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.logTopic}>{log.topic}</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 3 }}>
                {log.subject ? <Text style={s.logMeta}>{log.subject}</Text> : null}
                {log.group_name ? <Text style={[s.logMeta, { color: colors.primary + 'CC' }]}>{log.group_name}</Text> : null}
                {log.time_spent_minutes > 0 ? <Text style={s.logMeta}>{log.time_spent_minutes} min</Text> : null}
              </View>
            </View>
            {log.has_paper > 0 ? (
              <Text style={s.paperTag}>Paper ✓</Text>
            ) : null}
          </View>
        ))}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  pageTitle: { fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 4 },
  pageSub: { fontSize: 13, color: colors.textMuted },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6, marginTop: 8 },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, color: colors.text, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  groupPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  groupOption: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  groupOptionActive: { borderColor: colors.primary, backgroundColor: colors.primary + '22' },
  groupOptionText: { fontSize: 13, color: colors.textMuted },
  groupOptionTextActive: { color: colors.primary, fontWeight: '700' },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  submitBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptyText: { color: colors.textMuted, textAlign: 'center', padding: 20 },
  logCard: { backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.border },
  dateBadge: { backgroundColor: colors.primary + '22', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, alignItems: 'center', minWidth: 48 },
  dateText: { fontSize: 12, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  logTopic: { fontSize: 14, fontWeight: '700', color: colors.text },
  logMeta: { fontSize: 11, color: colors.textMuted },
  paperTag: { fontSize: 11, color: '#22CC6C', backgroundColor: '#22CC6C22', paddingVertical: 2, paddingHorizontal: 8, borderRadius: 10, fontWeight: '700' },
  subjectPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  subjectChip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  subjectChipActive: { borderColor: colors.primary, backgroundColor: colors.primary + '22' },
  subjectChipText: { fontSize: 12, color: colors.textMuted },
});
