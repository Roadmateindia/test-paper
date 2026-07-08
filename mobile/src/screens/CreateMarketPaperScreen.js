import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createMarketPaper, addMarketQuestion, deleteMarketQuestion, publishMarketPaper, getMarketPaperById } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

const EMPTY_Q = { question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', explanation: '' };
const OPTIONS = ['A', 'B', 'C', 'D'];

export default function CreateMarketPaperScreen({ navigation, route }) {
  const editId = route.params?.editId || null;
  const [paperId, setPaperId] = useState(editId || null);
  const [info, setInfo] = useState({ title: '', description: '', subject: '', price: '0' });
  const [questions, setQuestions] = useState([]);
  const [qForm, setQForm] = useState(EMPTY_Q);
  const [step, setStep] = useState(editId ? 2 : 1);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const scrollRef = useRef();

  useEffect(() => {
    if (editId) {
      getMarketPaperById(editId).then(r => {
        const p = r.data.paper;
        setInfo({ title: p.title, description: p.description || '', subject: p.subject || '', price: String(p.price || 0) });
      }).catch(() => {});
    }
  }, [editId]);

  const handleCreatePaper = async () => {
    if (!info.title.trim()) { Alert.alert('Error', 'Title is required'); return; }
    setSaving(true);
    try {
      const r = await createMarketPaper({ ...info, price: parseFloat(info.price) || 0 });
      setPaperId(r.data.id);
      setStep(2);
    } catch (e) { Alert.alert('Error', e.response?.data?.message || 'Failed to create'); }
    finally { setSaving(false); }
  };

  const handleAddQuestion = async () => {
    if (!qForm.question_text.trim() || !qForm.option_a.trim() || !qForm.option_b.trim()) {
      Alert.alert('Error', 'Question, Option A and Option B are required'); return;
    }
    setSaving(true);
    try {
      await addMarketQuestion(paperId, qForm);
      setQuestions(q => [...q, { ...qForm, id: Date.now() }]);
      setQForm(EMPTY_Q);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    } catch (e) { Alert.alert('Error', e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = (qid) => {
    Alert.alert('Remove Question', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try {
          await deleteMarketQuestion(paperId, qid);
          setQuestions(q => q.filter(x => x.id !== qid));
        } catch { Alert.alert('Error', 'Failed to remove'); }
      }},
    ]);
  };

  const handlePublish = async () => {
    if (questions.length === 0) { Alert.alert('Error', 'Add at least one question'); return; }
    Alert.alert('Submit for Review', 'Your paper will be reviewed by admin before publishing. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Submit', onPress: async () => {
        setPublishing(true);
        try {
          await publishMarketPaper(paperId);
          Alert.alert('Submitted!', 'Your paper is under review. You will be notified once approved.', [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        } catch (e) { Alert.alert('Error', e.response?.data?.message || 'Failed'); }
        finally { setPublishing(false); }
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={s.navBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={s.back}>← Back</Text></TouchableOpacity>
          <Text style={s.navTitle}>{editId ? 'Manage Paper' : 'Create Paper'}</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {step === 1 ? (
            /* ── Step 1: Paper info ── */
            <View style={s.card}>
              <Text style={s.sectionTitle}>Paper Details</Text>

              <Field label="Title *">
                <TextInput style={s.input} placeholder="e.g. RAS 2024 Mock Paper"
                  placeholderTextColor={colors.textMuted} value={info.title}
                  onChangeText={v => setInfo(i => ({ ...i, title: v }))} />
              </Field>

              <Field label="Subject">
                <TextInput style={s.input} placeholder="e.g. History, Maths, GK"
                  placeholderTextColor={colors.textMuted} value={info.subject}
                  onChangeText={v => setInfo(i => ({ ...i, subject: v }))} />
              </Field>

              <Field label="Description">
                <TextInput style={[s.input, s.multiline]} placeholder="What's covered in this paper?"
                  placeholderTextColor={colors.textMuted} value={info.description}
                  onChangeText={v => setInfo(i => ({ ...i, description: v }))}
                  multiline numberOfLines={3} />
              </Field>

              <Field label="Price (₹) — set 0 for free">
                <TextInput style={s.input} placeholder="0" keyboardType="numeric"
                  placeholderTextColor={colors.textMuted} value={info.price}
                  onChangeText={v => setInfo(i => ({ ...i, price: v }))} />
                {parseFloat(info.price) > 0 && (
                  <Text style={s.hint}>You earn 70% = ₹{(parseFloat(info.price) * 0.7).toFixed(0)} per sale</Text>
                )}
              </Field>

              <TouchableOpacity style={[s.btnPrimary, saving && s.btnDisabled]} disabled={saving} onPress={handleCreatePaper}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create & Add Questions →</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            /* ── Step 2: Add questions ── */
            <>
              <View style={s.card}>
                <Text style={s.sectionTitle}>Add Question</Text>

                <Field label="Question *">
                  <TextInput style={[s.input, s.multiline]} placeholder="Enter the question"
                    placeholderTextColor={colors.textMuted} value={qForm.question_text}
                    onChangeText={v => setQForm(q => ({ ...q, question_text: v }))}
                    multiline numberOfLines={3} />
                </Field>

                {['a','b','c','d'].map(opt => (
                  <Field key={opt} label={`Option ${opt.toUpperCase()}${opt === 'a' || opt === 'b' ? ' *' : ''}`}>
                    <TextInput style={s.input} placeholder={`Option ${opt.toUpperCase()}`}
                      placeholderTextColor={colors.textMuted} value={qForm[`option_${opt}`]}
                      onChangeText={v => setQForm(q => ({ ...q, [`option_${opt}`]: v }))} />
                  </Field>
                ))}

                <Field label="Correct Answer *">
                  <View style={s.optRow}>
                    {OPTIONS.map(O => (
                      <TouchableOpacity key={O} style={[s.optBtn, qForm.correct_option === O && s.optBtnActive]}
                        onPress={() => setQForm(q => ({ ...q, correct_option: O }))}>
                        <Text style={[s.optBtnText, qForm.correct_option === O && s.optBtnTextActive]}>{O}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </Field>

                <Field label="Explanation (optional)">
                  <TextInput style={s.input} placeholder="Why is this the correct answer?"
                    placeholderTextColor={colors.textMuted} value={qForm.explanation}
                    onChangeText={v => setQForm(q => ({ ...q, explanation: v }))} />
                </Field>

                <TouchableOpacity style={[s.btnSuccess, saving && s.btnDisabled]} disabled={saving} onPress={handleAddQuestion}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>+ Add Question</Text>}
                </TouchableOpacity>
              </View>

              {/* Questions added so far */}
              {questions.length > 0 && (
                <View style={s.card}>
                  <Text style={s.sectionTitle}>Added Questions ({questions.length})</Text>
                  {questions.map((q, i) => (
                    <View key={q.id} style={s.qRow}>
                      <Text style={s.qText} numberOfLines={2}>{i + 1}. {q.question_text}
                        <Text style={s.correctTag}> ✓{q.correct_option}</Text>
                      </Text>
                      <TouchableOpacity onPress={() => handleDelete(q.id)}>
                        <Text style={s.removeText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {/* Submit / Draft */}
              <View style={s.bottomRow}>
                <TouchableOpacity style={[s.btnOutline, { flex: 1 }]} onPress={() => navigation.goBack()}>
                  <Text style={s.btnOutlineText}>Save Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.btnPrimary, { flex: 2 }, (publishing || questions.length === 0) && s.btnDisabled]}
                  disabled={publishing || questions.length === 0}
                  onPress={handlePublish}>
                  {publishing ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Submit for Review</Text>}
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, children }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textMuted }}>{label}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  navTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  scroll: { padding: spacing.lg, gap: 16 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 12, color: colors.text, fontSize: 14 },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  hint: { fontSize: 12, color: '#22C55E', marginTop: 2 },
  optRow: { flexDirection: 'row', gap: 10 },
  optBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgElevated, alignItems: 'center' },
  optBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optBtnText: { fontSize: 15, fontWeight: '700', color: colors.textMuted },
  optBtnTextActive: { color: '#fff' },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  qText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  correctTag: { color: '#22C55E', fontWeight: '700' },
  removeText: { color: '#EF4444', fontSize: 13, fontWeight: '600' },
  bottomRow: { flexDirection: 'row', gap: 12 },
  btnPrimary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  btnSuccess: { backgroundColor: '#22C55E', borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  btnOutline: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
