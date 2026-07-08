import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '../utils/theme';
import { submitRequest, getMyRequests, getCategories, getSubjects } from '../utils/api';

const STATUS_COLORS = {
  pending: '#F59E0B',
  acknowledged: '#3B82F6',
  done: '#22CC6C',
  rejected: '#EF4444',
};

export default function RequestScreen({ navigation }) {
  const [tab, setTab] = useState('new');
  const [type, setType] = useState('question');
  const [categories, setCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedCatId, setSelectedCatId] = useState('');
  const [selectedSubId, setSelectedSubId] = useState('');
  const [topic, setTopic] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    getCategories()
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedCatId) {
      getSubjects(selectedCatId)
        .then(({ data }) => setSubjects(data.subjects || []))
        .catch(() => {});
    } else {
      setSubjects([]);
      setSelectedSubId('');
    }
  }, [selectedCatId]);

  useEffect(() => {
    if (tab === 'history') loadHistory();
  }, [tab]);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data } = await getMyRequests();
      setMyRequests(data.requests || []);
    } catch {
      Alert.alert('Error', 'Could not load your requests');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmit = async () => {
    if (!message.trim()) {
      Alert.alert('Missing info', 'Please describe your request.');
      return;
    }
    if (type === 'question' && !topic.trim()) {
      Alert.alert('Missing info', 'Please enter the topic.');
      return;
    }
    if (type === 'subject' && !subjectName.trim()) {
      Alert.alert('Missing info', 'Please enter the subject name.');
      return;
    }

    setSubmitting(true);
    try {
      await submitRequest({
        type,
        category_id: selectedCatId || undefined,
        subject_id: selectedSubId || undefined,
        topic: type === 'question' ? topic.trim() : undefined,
        subject_name: type === 'subject' ? subjectName.trim() : undefined,
        message: message.trim(),
      });
      Alert.alert('Submitted!', 'Your request has been sent. We will review it soon.', [
        { text: 'OK', onPress: () => { setMessage(''); setTopic(''); setSubjectName(''); setTab('history'); } },
      ]);
    } catch (e) {
      Alert.alert('Error', e.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      {/* Tabs */}
      <View style={s.tabRow}>
        <TouchableOpacity style={[s.tab, tab === 'new' && s.tabActive]} onPress={() => setTab('new')}>
          <Text style={[s.tabText, tab === 'new' && s.tabTextActive]}>New Request</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, tab === 'history' && s.tabActive]} onPress={() => setTab('history')}>
          <Text style={[s.tabText, tab === 'history' && s.tabTextActive]}>My Requests</Text>
        </TouchableOpacity>
      </View>

      {tab === 'new' ? (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.formScroll}>
            <Text style={s.sectionLabel}>Request Type</Text>
            <View style={s.typeRow}>
              <TouchableOpacity style={[s.typeBtn, type === 'question' && s.typeBtnActive]} onPress={() => setType('question')}>
                <Text style={[s.typeBtnText, type === 'question' && s.typeBtnTextActive]}>📝 Questions</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.typeBtn, type === 'subject' && s.typeBtnActive]} onPress={() => setType('subject')}>
                <Text style={[s.typeBtnText, type === 'subject' && s.typeBtnTextActive]}>📚 Subject</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.sectionLabel}>Course (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              <TouchableOpacity
                style={[s.chip, !selectedCatId && s.chipActive]}
                onPress={() => setSelectedCatId('')}
              >
                <Text style={[s.chipText, !selectedCatId && s.chipTextActive]}>Any</Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[s.chip, selectedCatId === c.id && s.chipActive]}
                  onPress={() => setSelectedCatId(c.id)}
                >
                  <Text style={[s.chipText, selectedCatId === c.id && s.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {selectedCatId && subjects.length > 0 && (
              <>
                <Text style={s.sectionLabel}>Subject (optional)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                  <TouchableOpacity
                    style={[s.chip, !selectedSubId && s.chipActive]}
                    onPress={() => setSelectedSubId('')}
                  >
                    <Text style={[s.chipText, !selectedSubId && s.chipTextActive]}>Any</Text>
                  </TouchableOpacity>
                  {subjects.map((sub) => (
                    <TouchableOpacity
                      key={sub.id}
                      style={[s.chip, selectedSubId === sub.id && s.chipActive]}
                      onPress={() => setSelectedSubId(sub.id)}
                    >
                      <Text style={[s.chipText, selectedSubId === sub.id && s.chipTextActive]}>{sub.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {type === 'question' && (
              <>
                <Text style={s.sectionLabel}>Topic / Chapter *</Text>
                <TextInput
                  style={s.input}
                  placeholder="e.g. Laws of Motion, Organic Chemistry..."
                  placeholderTextColor={colors.textMuted}
                  value={topic}
                  onChangeText={setTopic}
                />
              </>
            )}

            {type === 'subject' && (
              <>
                <Text style={s.sectionLabel}>Subject Name *</Text>
                <TextInput
                  style={s.input}
                  placeholder="e.g. Environmental Science, Biotechnology..."
                  placeholderTextColor={colors.textMuted}
                  value={subjectName}
                  onChangeText={setSubjectName}
                />
              </>
            )}

            <Text style={s.sectionLabel}>Details / Message *</Text>
            <TextInput
              style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]}
              placeholder={
                type === 'question'
                  ? 'How many questions? What difficulty level? Any specific sub-topics?'
                  : 'Why should this subject be added? Any specific exam or syllabus?'
              }
              placeholderTextColor={colors.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity style={[s.submitBtn, submitting && { opacity: 0.6 }]} onPress={handleSubmit} disabled={submitting}>
              {submitting ? <ActivityIndicator color="#fff" /> : <Text style={s.submitBtnText}>Submit Request</Text>}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <ScrollView contentContainerStyle={s.historyScroll}>
          {loadingHistory ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
          ) : myRequests.length === 0 ? (
            <View style={s.emptyBox}>
              <Text style={s.emptyText}>No requests yet</Text>
              <Text style={s.emptySubtext}>Submit a request and track it here</Text>
            </View>
          ) : (
            myRequests.map((r) => (
              <View key={r.id} style={s.reqCard}>
                <View style={s.reqHeader}>
                  <View style={[s.typeBadge, { backgroundColor: r.type === 'question' ? colors.primary + '22' : '#A855F722' }]}>
                    <Text style={[s.typeBadgeText, { color: r.type === 'question' ? colors.primary : '#A855F7' }]}>
                      {r.type === 'question' ? '📝 Questions' : '📚 Subject'}
                    </Text>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: STATUS_COLORS[r.status] + '22' }]}>
                    <Text style={[s.statusText, { color: STATUS_COLORS[r.status] }]}>{r.status.toUpperCase()}</Text>
                  </View>
                </View>
                {r.category_name && <Text style={s.reqMeta}>Course: {r.category_name}</Text>}
                {r.topic && <Text style={s.reqMeta}>Topic: {r.topic}</Text>}
                {r.subject_name && <Text style={s.reqMeta}>Subject: {r.subject_name}</Text>}
                <Text style={s.reqMessage} numberOfLines={3}>{r.message}</Text>
                {r.admin_note ? (
                  <View style={s.adminNoteBox}>
                    <Text style={s.adminNoteLabel}>Admin Reply</Text>
                    <Text style={s.adminNoteText}>{r.admin_note}</Text>
                  </View>
                ) : null}
                <Text style={s.reqDate}>{new Date(r.created_at).toLocaleDateString('en-IN')}</Text>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { fontWeight: '600', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  formScroll: { padding: spacing.md, gap: 4 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 8, marginTop: 8 },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  typeBtn: { flex: 1, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.bgCard },
  typeBtnActive: { borderColor: colors.primary, backgroundColor: colors.primary + '1A' },
  typeBtnText: { fontWeight: '700', color: colors.textMuted },
  typeBtnTextActive: { color: colors.primary },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard, marginRight: 8 },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary + '1A' },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  chipTextActive: { color: colors.primary },
  input: { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 14, color: colors.text, marginBottom: 8 },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  submitBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  historyScroll: { padding: spacing.md, gap: 12 },
  emptyBox: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptySubtext: { fontSize: 14, color: colors.textMuted, marginTop: 6 },
  reqCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, gap: 6 },
  reqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  typeBadgeText: { fontSize: 12, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: '800' },
  reqMeta: { fontSize: 12, color: colors.textMuted },
  reqMessage: { fontSize: 14, color: colors.text },
  adminNoteBox: { backgroundColor: colors.bgElevated, borderRadius: radius.sm, padding: 8, borderLeftWidth: 3, borderLeftColor: colors.primary },
  adminNoteLabel: { fontSize: 10, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', marginBottom: 2 },
  adminNoteText: { fontSize: 13, color: colors.text },
  reqDate: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
