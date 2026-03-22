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
  Switch,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const EVENT_CATEGORIES = ['Networking', 'Cultural', 'Settlement', 'Business', 'Lifestyle', 'Sports', 'Religious', 'Education', 'Other'];
const REFUND_OPTIONS = [
  { label: 'No refunds', value: 0 },
  { label: '24 hours before', value: 24 },
  { label: '48 hours before', value: 48 },
  { label: '72 hours before', value: 72 },
  { label: '1 week before', value: 168 },
];
const PLATFORM_FEE = 8;

export default function CreateEventScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const communities = currentUser?.communities || [];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDateStr, setEndDateStr] = useState('');
  const [endTime, setEndTime] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [price, setPrice] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('');
  const [refundDeadline, setRefundDeadline] = useState(48);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const ticketPrice = parseFloat(price) || 0;
  const platformFee = Math.round(ticketPrice * PLATFORM_FEE) / 100;
  const organizerReceives = Math.round((ticketPrice - platformFee) * 100) / 100;

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Event title is required.'); return; }
    if (!dateStr.trim()) { setError('Start date is required (YYYY-MM-DD).'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) { setError('Use date format: YYYY-MM-DD'); return; }
    const time = startTime.trim() || '09:00';
    if (!/^\d{2}:\d{2}$/.test(time)) { setError('Use time format: HH:MM'); return; }
    const combined = new Date(`${dateStr.trim()}T${time}:00`);
    if (isNaN(combined.getTime())) { setError('Invalid date or time.'); return; }
    if (!isFree && ticketPrice <= 0) { setError('Enter a valid ticket price for paid events.'); return; }

    let endDateCombined: string | undefined;
    if (endDateStr.trim()) {
      const et = endTime.trim() || '17:00';
      const ed = new Date(`${endDateStr.trim()}T${et}:00`);
      if (!isNaN(ed.getTime())) endDateCombined = ed.toISOString();
    }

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
          address: address.trim() || undefined,
          date: combined.toISOString(),
          endDate: endDateCombined,
          category: category || undefined,
          price: isFree ? 0 : ticketPrice,
          maxCapacity: maxCapacity ? parseInt(maxCapacity) : undefined,
          refundDeadlineHours: isFree ? undefined : refundDeadline,
          tags: tags.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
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
      setTimeout(() => router.back(), 1800);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <View style={[s.successWrap, { backgroundColor: theme.background }]}>
        <View style={[s.successCard, { backgroundColor: theme.surface }]}>
          <View style={[s.successIcon, { backgroundColor: Colors.success + '15' }]}>
            <Feather name="check-circle" size={44} color={Colors.success} />
          </View>
          <Text style={[s.successTitle, { color: theme.text }]}>Event Published!</Text>
          <Text style={[s.successBody, { color: theme.textSecondary }]}>
            Your event is now live and visible to your community. You can manage it from My Events.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.header, {
        paddingTop: insets.top + webTop + 12,
        backgroundColor: theme.surface,
        borderBottomColor: theme.border,
      }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Feather name="x" size={22} color={theme.textSecondary} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]}>Host an Event</Text>
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[s.postBtn, { backgroundColor: Colors.primary, opacity: submitting ? 0.6 : 1 }]}
        >
          {submitting
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.postText}>Publish</Text>}
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!!error && (
            <View style={[s.errorBanner, { backgroundColor: Colors.error + '18' }]}>
              <Feather name="alert-circle" size={14} color={Colors.error} />
              <Text style={[s.errorText, { color: Colors.error }]}>{error}</Text>
            </View>
          )}

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <MaterialCommunityIcons name="calendar-edit" size={18} color={Colors.primary} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Event Details</Text>
            </View>

            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Title *</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. Maghrebi Developer Meetup"
              placeholderTextColor={theme.textTertiary}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />

            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Start</Text>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <View style={[s.inputIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="calendar" size={14} color={theme.textTertiary} />
                  <TextInput
                    style={[s.inputInner, { color: theme.text }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textTertiary}
                    value={dateStr}
                    onChangeText={setDateStr}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                </View>
              </View>
              <View style={{ width: 8 }} />
              <View style={{ flex: 0.65 }}>
                <View style={[s.inputIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="clock" size={14} color={theme.textTertiary} />
                  <TextInput
                    style={[s.inputInner, { color: theme.text }]}
                    placeholder="HH:MM"
                    placeholderTextColor={theme.textTertiary}
                    value={startTime}
                    onChangeText={setStartTime}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>

            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>End (optional)</Text>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <View style={[s.inputIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="calendar" size={14} color={theme.textTertiary} />
                  <TextInput
                    style={[s.inputInner, { color: theme.text }]}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textTertiary}
                    value={endDateStr}
                    onChangeText={setEndDateStr}
                    keyboardType="numbers-and-punctuation"
                    maxLength={10}
                  />
                </View>
              </View>
              <View style={{ width: 8 }} />
              <View style={{ flex: 0.65 }}>
                <View style={[s.inputIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                  <Feather name="clock" size={14} color={theme.textTertiary} />
                  <TextInput
                    style={[s.inputInner, { color: theme.text }]}
                    placeholder="HH:MM"
                    placeholderTextColor={theme.textTertiary}
                    value={endTime}
                    onChangeText={setEndTime}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>
          </View>

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <Feather name="map-pin" size={18} color={Colors.secondary} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Location</Text>
            </View>
            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Venue Name</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. Montreal Community Centre"
              placeholderTextColor={theme.textTertiary}
              value={location}
              onChangeText={setLocation}
            />
            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Full Address</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. 123 Main St, Montreal, QC"
              placeholderTextColor={theme.textTertiary}
              value={address}
              onChangeText={setAddress}
            />
          </View>

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <MaterialCommunityIcons name="tag-multiple" size={18} color={Colors.accent} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Category & Tags</Text>
            </View>
            <View style={s.chipGrid}>
              {EVENT_CATEGORIES.map(cat => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(prev => prev === cat ? '' : cat)}
                  style={[s.chip, {
                    backgroundColor: category === cat ? Colors.primary : theme.surfaceSecondary,
                    borderColor: category === cat ? Colors.primary : theme.border,
                  }]}
                >
                  <Text style={[s.chipText, { color: category === cat ? '#fff' : theme.textSecondary }]}>{cat}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[s.fieldLabel, { color: theme.textSecondary, marginTop: 12 }]}>Tags (comma separated)</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. tech, developers, north-africa"
              placeholderTextColor={theme.textTertiary}
              value={tags}
              onChangeText={setTags}
            />
          </View>

          {communities.length > 0 && (
            <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={s.cardHeader}>
                <MaterialCommunityIcons name="account-group" size={18} color={Colors.secondary} />
                <Text style={[s.cardLabel, { color: theme.text }]}>Community</Text>
              </View>
              <View style={s.chipGrid}>
                <Pressable
                  onPress={() => setCommunityId('')}
                  style={[s.chip, {
                    backgroundColor: communityId === '' ? Colors.secondary : theme.surfaceSecondary,
                    borderColor: communityId === '' ? Colors.secondary : theme.border,
                  }]}
                >
                  <Text style={[s.chipText, { color: communityId === '' ? '#fff' : theme.textSecondary }]}>All</Text>
                </Pressable>
                {communities.map((c: any) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCommunityId(c.id)}
                    style={[s.chip, {
                      backgroundColor: communityId === c.id ? Colors.secondary : theme.surfaceSecondary,
                      borderColor: communityId === c.id ? Colors.secondary : theme.border,
                    }]}
                  >
                    <Text style={[s.chipText, { color: communityId === c.id ? '#fff' : theme.textSecondary }]}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <Feather name="dollar-sign" size={18} color={Colors.success} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Pricing & Tickets</Text>
            </View>
            <View style={s.admissionRow}>
              <Pressable
                onPress={() => setIsFree(true)}
                style={[s.admissionBtn, {
                  backgroundColor: isFree ? Colors.success + '15' : theme.surfaceSecondary,
                  borderColor: isFree ? Colors.success : theme.border,
                  flex: 1,
                }]}
              >
                <Feather name="gift" size={16} color={isFree ? Colors.success : theme.textTertiary} />
                <Text style={[s.admissionText, { color: isFree ? Colors.success : theme.textSecondary }]}>Free Event</Text>
              </Pressable>
              <View style={{ width: 10 }} />
              <Pressable
                onPress={() => setIsFree(false)}
                style={[s.admissionBtn, {
                  backgroundColor: !isFree ? Colors.primary + '15' : theme.surfaceSecondary,
                  borderColor: !isFree ? Colors.primary : theme.border,
                  flex: 1,
                }]}
              >
                <Feather name="credit-card" size={16} color={!isFree ? Colors.primary : theme.textTertiary} />
                <Text style={[s.admissionText, { color: !isFree ? Colors.primary : theme.textSecondary }]}>Paid Event</Text>
              </Pressable>
            </View>

            {!isFree && (
              <>
                <Text style={[s.fieldLabel, { color: theme.textSecondary, marginTop: 14 }]}>Ticket Price ($)</Text>
                <TextInput
                  style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border, fontSize: 18, fontFamily: 'Inter_600SemiBold' }]}
                  placeholder="0.00"
                  placeholderTextColor={theme.textTertiary}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  maxLength={8}
                />
                {ticketPrice > 0 && (
                  <View style={[s.feeBreakdown, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
                    <View style={s.feeRow}>
                      <Text style={[s.feeLabel, { color: theme.textSecondary }]}>Ticket price</Text>
                      <Text style={[s.feeValue, { color: theme.text }]}>${ticketPrice.toFixed(2)}</Text>
                    </View>
                    <View style={s.feeRow}>
                      <Text style={[s.feeLabel, { color: theme.textSecondary }]}>VillaGo platform fee ({PLATFORM_FEE}%)</Text>
                      <Text style={[s.feeValue, { color: Colors.error }]}>-${platformFee.toFixed(2)}</Text>
                    </View>
                    <View style={[s.feeDivider, { backgroundColor: theme.border }]} />
                    <View style={s.feeRow}>
                      <Text style={[s.feeLabel, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>You receive per ticket</Text>
                      <Text style={[s.feeValue, { color: Colors.success, fontFamily: 'Inter_700Bold' }]}>${organizerReceives.toFixed(2)}</Text>
                    </View>
                  </View>
                )}

                <Text style={[s.fieldLabel, { color: theme.textSecondary, marginTop: 14 }]}>Refund Policy</Text>
                <View style={s.chipGrid}>
                  {REFUND_OPTIONS.map(opt => (
                    <Pressable
                      key={opt.value}
                      onPress={() => setRefundDeadline(opt.value)}
                      style={[s.chip, {
                        backgroundColor: refundDeadline === opt.value ? Colors.secondary : theme.surfaceSecondary,
                        borderColor: refundDeadline === opt.value ? Colors.secondary : theme.border,
                      }]}
                    >
                      <Text style={[s.chipText, { color: refundDeadline === opt.value ? '#fff' : theme.textSecondary }]}>{opt.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            <Text style={[s.fieldLabel, { color: theme.textSecondary, marginTop: 14 }]}>Max Capacity (optional)</Text>
            <View style={[s.inputIcon, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
              <Feather name="users" size={14} color={theme.textTertiary} />
              <TextInput
                style={[s.inputInner, { color: theme.text }]}
                placeholder="Leave empty for unlimited"
                placeholderTextColor={theme.textTertiary}
                value={maxCapacity}
                onChangeText={setMaxCapacity}
                keyboardType="number-pad"
                maxLength={5}
              />
            </View>
          </View>

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <Feather name="align-left" size={18} color={Colors.primary} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Description</Text>
            </View>
            <TextInput
              style={[s.textarea, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="What's this event about? Who should attend? What should people expect? Include any dress code, items to bring, etc."
              placeholderTextColor={theme.textTertiary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              maxLength={500}
            />
            <Text style={[s.charCount, { color: theme.textTertiary }]}>{description.length}/500</Text>
          </View>

          <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.cardHeader}>
              <Feather name="phone" size={18} color={theme.textSecondary} />
              <Text style={[s.cardLabel, { color: theme.text }]}>Contact Info (optional)</Text>
            </View>
            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Email</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="organizer@email.com"
              placeholderTextColor={theme.textTertiary}
              value={contactEmail}
              onChangeText={setContactEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Text style={[s.fieldLabel, { color: theme.textSecondary }]}>Phone</Text>
            <TextInput
              style={[s.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor={theme.textTertiary}
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={[s.subscriptionNote, { backgroundColor: Colors.primary + '08', borderColor: Colors.primary + '20' }]}>
            <MaterialCommunityIcons name="shield-check" size={16} color={Colors.primary} />
            <Text style={[s.subNoteText, { color: Colors.primary }]}>
              Pro & Premium subscribers can host unlimited events
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1,
  },
  backBtn: { padding: 4, minWidth: 40, alignItems: 'flex-start' },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  postBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, minWidth: 72, alignItems: 'center' },
  postText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  content: { padding: 16, gap: 12 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10 },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  cardLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  fieldLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', marginBottom: 6, marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, fontFamily: 'Inter_400Regular' },
  inputIcon: { height: 46, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputInner: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  row: { flexDirection: 'row' },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  admissionRow: { flexDirection: 'row' },
  admissionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  admissionText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  feeBreakdown: { borderRadius: 12, borderWidth: 1, padding: 14, marginTop: 12, gap: 8 },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feeLabel: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  feeValue: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  feeDivider: { height: 1, marginVertical: 2 },
  textarea: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, fontSize: 15, fontFamily: 'Inter_400Regular', minHeight: 110 },
  charCount: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  subscriptionNote: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  subNoteText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  successCard: { borderRadius: 20, padding: 32, alignItems: 'center', gap: 10, width: '100%', maxWidth: 320 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  successBody: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
});
