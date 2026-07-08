import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../store/authStore';
import { getCategories, getInstitutes } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function SetupScreen() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [categories, setCategories] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [selectedCat, setSelectedCat] = useState(null);
  const [selectedInst, setSelectedInst] = useState(null);
  const [referralCode, setReferralCode] = useState('');
  const [loading, setLoading] = useState(false);
  const { updateProfile } = useAuthStore();

  useEffect(() => {
    getCategories().then(r => setCategories(r.data.categories)).catch(() => {});
    getInstitutes().then(r => setInstitutes(r.data.institutes)).catch(() => {});
  }, []);

  const handleFinish = async () => {
    if (!name.trim() || !selectedCat) return;
    setLoading(true);
    try {
      await updateProfile({ name: name.trim(), categoryId: selectedCat.id, instituteId: selectedInst?.id || null, referralCode: referralCode.trim() || undefined });
    } catch {
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Set up your profile</Text>
        <View style={styles.progress}>
          {[1, 2, 3].map(s => (
            <View key={s} style={[styles.dot, { backgroundColor: s <= step ? colors.primary : colors.border }]} />
          ))}
        </View>

        {step === 1 && (
          <View style={styles.step}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              autoFocus
            />
            <TouchableOpacity
              style={[styles.btn, !name.trim() && styles.btnDisabled]}
              disabled={!name.trim()}
              onPress={() => setStep(2)}
            >
              <Text style={styles.btnText}>Continue →</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 2 && (
          <View style={styles.step}>
            <Text style={styles.label}>Select your course</Text>
            {categories.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.optCard, selectedCat?.id === cat.id && styles.optCardActive]}
                onPress={() => setSelectedCat(cat)}
              >
                <Text style={styles.optCardText}>{cat.name}</Text>
                {cat.description && (
                  <Text style={styles.optCardSub}>{cat.description.slice(0, 50)}</Text>
                )}
              </TouchableOpacity>
            ))}
            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.btn, styles.btnOutline, { flex: 1 }]} onPress={() => setStep(1)}>
                <Text style={styles.btnOutlineText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, { flex: 2 }, !selectedCat && styles.btnDisabled]}
                disabled={!selectedCat}
                onPress={() => setStep(3)}
              >
                <Text style={styles.btnText}>Continue →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.step}>
            <Text style={styles.label}>Institute / Library</Text>
            <Text style={styles.sublabel}>Optional — helps track batch performance</Text>
            {/* Referral code */}
            <View style={{ marginTop: 4, gap: 6 }}>
              <Text style={styles.sublabel}>Referral code (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. TK8X2A"
                placeholderTextColor={colors.textMuted}
                value={referralCode}
                onChangeText={t => setReferralCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={10}
              />
            </View>
            <TouchableOpacity
              style={[styles.optCard, !selectedInst && styles.optCardActive]}
              onPress={() => setSelectedInst(null)}
            >
              <Text style={styles.optCardText}>Skip — No institute</Text>
            </TouchableOpacity>
            {institutes.map(inst => (
              <TouchableOpacity
                key={inst.id}
                style={[styles.optCard, selectedInst?.id === inst.id && styles.optCardActive]}
                onPress={() => setSelectedInst(inst)}
              >
                <Text style={styles.optCardText}>{inst.name}</Text>
                <Text style={styles.optCardSub}>{inst.code} · {inst.address}</Text>
              </TouchableOpacity>
            ))}
            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.btn, styles.btnOutline, { flex: 1 }]} onPress={() => setStep(2)}>
                <Text style={styles.btnOutlineText}>← Back</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 2 }]} onPress={handleFinish} disabled={loading}>
                {loading
                  ? <ActivityIndicator color="white" />
                  : <Text style={styles.btnText}>Finish Setup 🎯</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: 16 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  progress: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  step: { gap: 12 },
  label: { fontSize: 16, fontWeight: '700', color: colors.text },
  sublabel: { fontSize: 13, color: colors.textMuted, marginTop: -8 },
  input: {
    backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: 14, color: colors.text, fontSize: 16,
  },
  optCard: {
    backgroundColor: colors.bgCard, borderWidth: 2, borderColor: colors.border,
    borderRadius: radius.md, padding: 14, gap: 4,
  },
  optCardActive: { borderColor: colors.primary, backgroundColor: 'rgba(108,71,255,0.1)' },
  optCardText: { color: colors.text, fontWeight: '600', fontSize: 15 },
  optCardSub: { color: colors.textMuted, fontSize: 12 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 16, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  btnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  btnOutlineText: { color: colors.text, fontWeight: '600', fontSize: 15 },
});
