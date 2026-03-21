import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const EVENT_CATEGORIES = ['Networking', 'Cultural', 'Settlement', 'Business', 'Lifestyle', 'Sports', 'Other'];

export default function CreateEventScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const communities = currentUser?.communities || [];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [category, setCategory] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [price, setPrice] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Event title is required.'); return; }
    if (!dateStr.trim()) { setError('Date is required (YYYY-MM-DD).'); return; }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateStr.trim())) { setError('Use format: YYYY-MM-DD'); return; }
    const time = timeStr.trim() || '09:00';
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!timeRegex.test(time)) { setError('Use time format: HH:MM'); return; }
    const combined = new Date(`${dateStr.trim()}T${time}:00`);
    if (isNaN(combined.getTime())) { setError('Invalid date or time.'); return; }

    setSubmitting(true);
    setError('');
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL('/api/events', base);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          location: location.trim() || undefined,
          date: combined.toISOString(),
          category: category || undefined,
          price: isFree ? 0 : parseFloat(price) || 0,
          communityId: communityId || undefined,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setError(json.message || 'Failed to create event.');
        setSubmitting(false);
        return;
      }
      setSuccess(true);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => router.back(), 1500);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <View style={[styles.successWrap, { backgroundColor: theme.background }]}>
        <View style={[styles.successCard, { backgroundColor: theme.surface }]}>
          <View style={[styles.successIcon, { backgroundColor: Colors.success + '15' }]}>
            <Feather name="check-circle" size={40} color={Colors.success} />
          </View>
          <Text style={[styles.successTitle, { color: theme.text }]}>Event Posted!</Text>
          <Text style={[styles.successBody, { color: theme.textSecondary }]}>
            Your event is now live in the community feed.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, {
        paddingTop: insets.top + webTop + 12,
        backgroundColor: theme.surface,
        borderBottomColor: theme.border,
      }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="x" size={22} color={theme.textSecondary} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Host an Event</Text>
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[styles.postBtn, { backgroundColor: Colors.primary, opacity: submitting ? 0.6 : 1 }]}
        >
          {submitting
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={styles.postText}>Post</Text>}
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!!error && (
            <View style={[styles.errorBanner, { backgroundColor: Colors.error + '18' }]}>
              <Feather name="alert-circle" size={14} color={Colors.error} />
              <Text style={[styles.errorText, { color: Colors.error }]}>{error}</Text>
            </View>
          )}

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="calendar-edit" size={18} color={Colors.primary} />
              <Text style={[styles.cardLabel, { color: theme.text }]}>Event Details</Text>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Title *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="Give your event a name..."
              placeholderTextColor={theme.textTertiary}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Date *</Text>
                <View style={[styles.inputWithIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="calendar" size={15} color={theme.textTertiary} />
                  <TextInput
                    style={[styles.inputInner, { color: theme.text }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textTertiary}
                    value={dateStr}
                    onChangeText={setDateStr}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                </View>
              </View>
              <View style={{ width: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Time</Text>
                <View style={[styles.inputWithIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="clock" size={15} color={theme.textTertiary} />
                  <TextInput
                    style={[styles.inputInner, { color: theme.text }]}
                    placeholder="HH:MM"
                    placeholderTextColor={theme.textTertiary}
                    value={timeStr}
                    onChangeText={setTimeStr}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Location</Text>
            <View style={[styles.inputWithIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
              <Feather name="map-pin" size={15} color={theme.textTertiary} />
              <TextInput
                style={[styles.inputInner, { color: theme.text }]}
                placeholder="Venue name, city..."
                placeholderTextColor={theme.textTertiary}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <MaterialCommunityIcons name="tag-multiple" size={18} color={Colors.secondary} />
              <Text style={[styles.cardLabel, { color: theme.text }]}>Category</Text>
            </View>
            <View style={styles.chipGrid}>
              {EVENT_CATEGORIES.map(cat => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(prev => prev === cat ? '' : cat)}
                  style={[styles.chip, {
                    backgroundColor: category === cat ? Colors.primary : theme.surfaceSecondary,
                    borderColor: category === cat ? Colors.primary : theme.border,
                  }]}
                >
                  <Text style={[styles.chipText, { color: category === cat ? '#fff' : theme.textSecondary }]}>{cat}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {communities.length > 0 && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.cardHeader}>
                <MaterialCommunityIcons name="account-group" size={18} color={Colors.accent} />
                <Text style={[styles.cardLabel, { color: theme.text }]}>Community</Text>
              </View>
              <View style={styles.chipGrid}>
                <Pressable
                  onPress={() => setCommunityId('')}
                  style={[styles.chip, {
                    backgroundColor: communityId === '' ? Colors.secondary : theme.surfaceSecondary,
                    borderColor: communityId === '' ? Colors.secondary : theme.border,
                  }]}
                >
                  <Text style={[styles.chipText, { color: communityId === '' ? '#fff' : theme.textSecondary }]}>All Communities</Text>
                </Pressable>
                {communities.map((c: any) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCommunityId(c.id)}
                    style={[styles.chip, {
                      backgroundColor: communityId === c.id ? Colors.secondary : theme.surfaceSecondary,
                      borderColor: communityId === c.id ? Colors.secondary : theme.border,
                    }]}
                  >
                    <Text style={[styles.chipText, { color: communityId === c.id ? '#fff' : theme.textSecondary }]}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <Feather name="dollar-sign" size={18} color={Colors.success} />
              <Text style={[styles.cardLabel, { color: theme.text }]}>Admission</Text>
            </View>
            <View style={styles.admissionRow}>
              <Pressable
                onPress={() => setIsFree(true)}
                style={[styles.admissionBtn, {
                  backgroundColor: isFree ? Colors.success + '15' : theme.surfaceSecondary,
                  borderColor: isFree ? Colors.success : theme.border,
                  flex: 1,
                }]}
              >
                <Feather name="check-circle" size={16} color={isFree ? Colors.success : theme.textTertiary} />
                <Text style={[styles.admissionText, { color: isFree ? Colors.success : theme.textSecondary }]}>Free</Text>
              </Pressable>
              <View style={{ width: 10 }} />
              <Pressable
                onPress={() => setIsFree(false)}
                style={[styles.admissionBtn, {
                  backgroundColor: !isFree ? Colors.primary + '15' : theme.surfaceSecondary,
                  borderColor: !isFree ? Colors.primary : theme.border,
                  flex: 1,
                }]}
              >
                <Feather name="dollar-sign" size={16} color={!isFree ? Colors.primary : theme.textTertiary} />
                <Text style={[styles.admissionText, { color: !isFree ? Colors.primary : theme.textSecondary }]}>Paid</Text>
              </Pressable>
            </View>
            {!isFree && (
              <View style={{ marginTop: 12 }}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Ticket Price ($)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
                  placeholder="e.g. 25.00"
                  placeholderTextColor={theme.textTertiary}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  maxLength={8}
                />
              </View>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.cardHeader}>
              <Feather name="align-left" size={18} color={Colors.primary} />
              <Text style={[styles.cardLabel, { color: theme.text }]}>Description</Text>
            </View>
            <TextInput
              style={[styles.textarea, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="Tell your community what this event is about, who should come, what to bring..."
              placeholderTextColor={theme.textTertiary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              maxLength={500}
            />
            <Text style={[styles.charCount, { color: theme.textTertiary }]}>{description.length}/500</Text>
          </View>

          <View style={[styles.subscriptionNote, { backgroundColor: Colors.primary + '10', borderColor: Colors.primary + '30' }]}>
            <MaterialCommunityIcons name="shield-check" size={16} color={Colors.primary} />
            <Text style={[styles.subscriptionNoteText, { color: Colors.primary }]}>
              Available on Pro & Premium subscriptions
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4, minWidth: 40, alignItems: 'flex-start' },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  postBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, minWidth: 60, alignItems: 'center' },
  postText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  content: { padding: 16, gap: 12 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  fieldLabel: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 6,
    marginTop: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  inputWithIcon: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputInner: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  row: { flexDirection: 'row' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  admissionRow: { flexDirection: 'row' },
  admissionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  admissionText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  textarea: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    minHeight: 110,
  },
  charCount: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  subscriptionNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  subscriptionNoteText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  successCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 320,
  },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  successBody: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
});
