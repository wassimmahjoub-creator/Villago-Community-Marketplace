import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { apiRequest } from '@/lib/query-client';
import { useApp } from '@/lib/store';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useApp();
  const { showToast } = useToast();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Enter a valid email';
    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await apiRequest('POST', '/api/auth/register', { name: name.trim(), email: email.trim(), password });
      const data = await res.json();
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await login(data.token, data.user);
      showToast('Account created!', 'success');
      router.replace('/onboarding');
    } catch (err: any) {
      const msg = err.message || 'Registration failed';
      let errorText = 'Something went wrong. Please try again.';
      try {
        const parsed = JSON.parse(msg.split(': ').slice(1).join(': '));
        errorText = parsed.message || errorText;
      } catch {
        if (msg.includes('409')) errorText = 'An account with this email already exists';
        else if (msg.includes('400')) errorText = 'Please check your information and try again';
      }
      showToast(errorText, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#F9FAFB' }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#111827" />
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Join VillaGo to find trusted professionals in your community</Text>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your name</Text>
            <View style={[styles.inputContainer, errors.name ? styles.inputError : null]}>
              <Feather name="user" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="What should we call you?"
                placeholderTextColor="#9CA3AF"
                value={name}
                onChangeText={t => { setName(t); if (errors.name) setErrors(prev => ({ ...prev, name: undefined })); }}
                autoCapitalize="words"
              />
            </View>
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email address</Text>
            <View style={[styles.inputContainer, errors.email ? styles.inputError : null]}>
              <Feather name="mail" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={t => { setEmail(t); if (errors.email) setErrors(prev => ({ ...prev, email: undefined })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.inputContainer, errors.password ? styles.inputError : null]}>
              <Feather name="lock" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.input}
                placeholder="At least 6 characters"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={t => { setPassword(t); if (errors.password) setErrors(prev => ({ ...prev, password: undefined })); }}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color="#9CA3AF" />
              </Pressable>
            </View>
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.submitButton, pressed && { opacity: 0.9 }, isSubmitting && styles.submitDisabled]}
          onPress={handleRegister}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>Create Account</Text>
          )}
        </Pressable>

        <Pressable style={styles.switchLink} onPress={() => router.replace('/auth/login')}>
          <Text style={styles.switchText}>Already have an account? </Text>
          <Text style={styles.switchTextBold}>Sign in</Text>
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 8 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#111827', marginTop: 16, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, fontFamily: 'Inter_400Regular', color: '#6B7280', marginTop: 8, lineHeight: 22 },
  form: { marginTop: 32, gap: 20 },
  inputGroup: { gap: 6 },
  label: { fontSize: 14, fontFamily: 'Inter_500Medium', color: '#374151' },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 12, borderWidth: 1.5, borderColor: '#E5E7EB', paddingHorizontal: 14, height: 52, gap: 10,
  },
  inputError: { borderColor: '#EF4444' },
  input: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: '#111827' },
  errorText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#EF4444' },
  submitButton: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center',
    marginTop: 32, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#FFFFFF' },
  switchLink: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  switchText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: '#6B7280' },
  switchTextBold: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
});
