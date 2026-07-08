import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import useAuthStore from '../store/authStore';
import { sendOTP } from '../utils/api';
import { colors, spacing, radius } from '../utils/theme';

export default function LoginScreen({ navigation }) {
  const [step, setStep] = useState('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const { login } = useAuthStore();
  const otpRef = useRef();


  const startCountdown = () => {
    setCountdown(60);
    const interval = setInterval(() => {
      setCountdown(c => { if (c <= 1) { clearInterval(interval); return 0; } return c - 1; });
    }, 1000);
  };

  const handleSendOTP = async () => {
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      Alert.alert('Invalid Number', 'Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const { data } = await sendOTP(mobile);
      if (data.otp) Alert.alert('Dev Mode OTP', `Your OTP is: ${data.otp}`);
      setStep('otp');
      startCountdown();
      setTimeout(() => otpRef.current?.focus(), 300);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) { Alert.alert('Error', 'Enter 6-digit OTP'); return; }
    setLoading(true);
    try {
      const data = await login(mobile, otp);
      // Navigation handled by App.js based on auth state
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        {/* Logo */}
        <View style={styles.logo}>
          <Text style={styles.logoEmoji}>📚</Text>
          <Text style={styles.logoText}>TestPrep</Text>
          <Text style={styles.logoSub}>Smart Exam Preparation</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          {step === 'mobile' ? (
            <>
              <Text style={styles.title}>Sign in / Register</Text>
              <Text style={styles.subtitle}>Enter your mobile number to get started</Text>
              <View style={styles.mobileRow}>
                <View style={styles.prefix}><Text style={styles.prefixText}>+91</Text></View>
                <TextInput
                  style={[styles.input, styles.mobileInput]}
                  placeholder="9876543210"
                  placeholderTextColor={colors.textMuted}
                  value={mobile}
                  onChangeText={t => setMobile(t.replace(/\D/g, '').slice(0, 10))}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
              <TouchableOpacity
                style={[styles.btn, mobile.length !== 10 && styles.btnDisabled]}
                disabled={loading || mobile.length !== 10}
                onPress={handleSendOTP}
              >
                {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Send OTP</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={() => setStep('mobile')} style={{ marginBottom: 12 }}>
                <Text style={{ color: colors.primary }}>← Back</Text>
              </TouchableOpacity>
              <Text style={styles.title}>Enter OTP</Text>
              <Text style={styles.subtitle}>Sent to +91 {mobile}</Text>
              <TextInput
                ref={otpRef}
                style={[styles.input, styles.otpInput]}
                placeholder="• • • • • •"
                placeholderTextColor={colors.textMuted}
                value={otp}
                onChangeText={t => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
              />
              <TouchableOpacity
                style={[styles.btn, otp.length !== 6 && styles.btnDisabled]}
                disabled={loading || otp.length !== 6}
                onPress={handleVerifyOTP}
              >
                {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Verify & Login</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={{ alignSelf: 'center', marginTop: 8 }}
                disabled={countdown > 0}
                onPress={handleSendOTP}
              >
                <Text style={{ color: countdown > 0 ? colors.textMuted : colors.primary, fontSize: 14 }}>
                  {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg },
  logo: { alignItems: 'center', gap: 8 },
  logoEmoji: { fontSize: 48 },
  logoText: { fontSize: 32, fontWeight: '800', color: colors.text },
  logoSub: { fontSize: 14, color: colors.textMuted },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: 16 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: -8 },
  mobileRow: { flexDirection: 'row' },
  prefix: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRightWidth: 0, borderTopLeftRadius: radius.sm, borderBottomLeftRadius: radius.sm, paddingHorizontal: 14, justifyContent: 'center' },
  prefixText: { color: colors.textMuted, fontSize: 15 },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, padding: 12, color: colors.text, fontSize: 15 },
  mobileInput: { flex: 1, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  otpInput: { fontSize: 24, textAlign: 'center', letterSpacing: 12, fontWeight: '700' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 16, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontWeight: '700', fontSize: 16 },
});
