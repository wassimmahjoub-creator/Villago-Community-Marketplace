import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { VENDORS } from '@/lib/data';
import { useToast } from '@/components/Toast';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MORNING_SLOTS = ['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];
const AFTERNOON_SLOTS = ['1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM'];
const EVENING_SLOTS = ['5:00 PM', '5:30 PM', '6:00 PM'];

function generateDates() {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      date: d.getDate(),
      day: DAYS[d.getDay() === 0 ? 6 : d.getDay() - 1],
      available: i !== 0 && i !== 6 && i !== 7,
      full: d,
    });
  }
  return dates;
}

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const vendor = VENDORS.find(v => v.id === id);
  const { showToast } = useToast();
  const dates = generateDates();
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const unavailableSlots = ['10:30 AM', '2:30 PM', '6:00 PM'];

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (!vendor) return null;

  const selectedDateObj = selectedDate !== null ? dates[selectedDate] : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Book Appointment</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 160 }}>
        <View style={[styles.vendorPreview, { borderBottomColor: theme.border }]}>
          <Image source={{ uri: vendor.avatar }} style={styles.vendorAvatar} />
          <View>
            <View style={styles.nameRow}>
              <Text style={[styles.vendorName, { color: theme.text }]}>{vendor.name}</Text>
              {vendor.isVerified && (
                <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.primary} />
              )}
            </View>
            <Text style={[styles.vendorTitle, { color: theme.textSecondary }]}>{vendor.title}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Select Date</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.datesRow}>
            {dates.map((d, i) => (
              <Pressable
                key={i}
                style={[
                  styles.dateCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  !d.available && { opacity: 0.4 },
                  selectedDate === i && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                ]}
                onPress={() => {
                  if (!d.available) return;
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  setSelectedDate(i);
                  setSelectedTime(null);
                }}
                disabled={!d.available}
              >
                <Text style={[styles.dateDay, { color: theme.textSecondary }, selectedDate === i && { color: '#FFFFFF' }]}>
                  {d.day}
                </Text>
                <Text style={[styles.dateNum, { color: theme.text }, selectedDate === i && { color: '#FFFFFF' }]}>
                  {d.date}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {selectedDate !== null && (
          <View style={styles.section}>
            <View style={styles.slotGroup}>
              <View style={styles.slotGroupHeader}>
                <Feather name="sunrise" size={16} color="#F59E0B" />
                <Text style={[styles.slotGroupTitle, { color: theme.text }]}>Morning</Text>
              </View>
              <View style={styles.slotsGrid}>
                {MORNING_SLOTS.map(slot => {
                  const unavailable = unavailableSlots.includes(slot);
                  const selected = selectedTime === slot;
                  return (
                    <Pressable
                      key={slot}
                      style={[
                        styles.slotButton,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                        unavailable && { opacity: 0.3 },
                        selected && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
                      ]}
                      onPress={() => {
                        if (unavailable) return;
                        if (Platform.OS !== 'web') Haptics.selectionAsync();
                        setSelectedTime(slot);
                      }}
                      disabled={unavailable}
                    >
                      <Text style={[
                        styles.slotText,
                        { color: theme.text },
                        unavailable && { textDecorationLine: 'line-through' as const },
                        selected && { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
                      ]}>
                        {slot}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.slotGroup}>
              <View style={styles.slotGroupHeader}>
                <Feather name="sun" size={16} color="#F97316" />
                <Text style={[styles.slotGroupTitle, { color: theme.text }]}>Afternoon</Text>
              </View>
              <View style={styles.slotsGrid}>
                {AFTERNOON_SLOTS.map(slot => {
                  const unavailable = unavailableSlots.includes(slot);
                  const selected = selectedTime === slot;
                  return (
                    <Pressable
                      key={slot}
                      style={[
                        styles.slotButton,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                        unavailable && { opacity: 0.3 },
                        selected && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
                      ]}
                      onPress={() => {
                        if (unavailable) return;
                        if (Platform.OS !== 'web') Haptics.selectionAsync();
                        setSelectedTime(slot);
                      }}
                      disabled={unavailable}
                    >
                      <Text style={[
                        styles.slotText,
                        { color: theme.text },
                        unavailable && { textDecorationLine: 'line-through' as const },
                        selected && { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
                      ]}>
                        {slot}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.slotGroup}>
              <View style={styles.slotGroupHeader}>
                <Feather name="moon" size={16} color={Colors.accent} />
                <Text style={[styles.slotGroupTitle, { color: theme.text }]}>Evening</Text>
              </View>
              <View style={styles.slotsGrid}>
                {EVENING_SLOTS.map(slot => {
                  const unavailable = unavailableSlots.includes(slot);
                  const selected = selectedTime === slot;
                  return (
                    <Pressable
                      key={slot}
                      style={[
                        styles.slotButton,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                        unavailable && { opacity: 0.3 },
                        selected && { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
                      ]}
                      onPress={() => {
                        if (unavailable) return;
                        if (Platform.OS !== 'web') Haptics.selectionAsync();
                        setSelectedTime(slot);
                      }}
                      disabled={unavailable}
                    >
                      <Text style={[
                        styles.slotText,
                        { color: theme.text },
                        unavailable && { textDecorationLine: 'line-through' as const },
                        selected && { color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
                      ]}>
                        {slot}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {(selectedDate !== null && selectedTime) && (
        <View style={[styles.bottomBar, {
          paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 16),
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
        }]}>
          <View style={styles.bookingSummary}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              {selectedDateObj?.day}, {selectedDateObj?.full.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}
            </Text>
            <Text style={[styles.summaryTime, { color: theme.text }]}>{selectedTime}</Text>
            <Text style={[styles.summaryFee, { color: Colors.primary }]}>
              {vendor.consultationFee > 0 ? `$${vendor.consultationFee}` : 'Free'}
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.confirmButton, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
            onPress={async () => {
              if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              try {
                const token = await getAuthToken();
                if (token) {
                  const base = getApiUrl();
                  await globalThis.fetch(new URL('/api/booking/review-prompt', base).toString(), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ vendorId: vendor.id, bookingDate: selectedDateObj?.full.toISOString() }),
                  }).catch(() => {});
                }
              } catch {}
              setShowConfirmation(true);
            }}
          >
            <Text style={styles.confirmText}>Confirm Booking</Text>
          </Pressable>
        </View>
      )}

      <Modal visible={showConfirmation} transparent animationType="fade">
        <View style={bStyles.overlay}>
          <View style={[bStyles.card, { backgroundColor: theme.surface }]}>
            <View style={bStyles.successIcon}>
              <Feather name="check" size={32} color="#FFF" />
            </View>
            <Text style={[bStyles.successTitle, { color: theme.text }]}>Booking Confirmed</Text>
            <Text style={[bStyles.successSub, { color: theme.textSecondary }]}>
              Your appointment with {vendor.name} is set for{' '}
              {selectedDateObj?.full.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })} at {selectedTime}.
            </Text>
            <Text style={[bStyles.reminderText, { color: theme.textTertiary }]}>
              We'll remind you to leave a review after your appointment so others in your community can benefit.
            </Text>
            <Pressable
              style={bStyles.doneBtn}
              onPress={() => {
                setShowConfirmation(false);
                router.back();
              }}
            >
              <Text style={bStyles.doneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const bStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 20, padding: 28, alignItems: 'center', width: '100%', maxWidth: 340 },
  successIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  successTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', marginBottom: 8 },
  successSub: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20, marginBottom: 16 },
  reminderText: { fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 17, marginBottom: 20, paddingHorizontal: 8 },
  doneBtn: { backgroundColor: Colors.primary, paddingVertical: 14, paddingHorizontal: 40, borderRadius: 14, width: '100%', alignItems: 'center' },
  doneBtnText: { color: '#FFF', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  vendorPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 12,
    borderBottomWidth: 1,
  },
  vendorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vendorName: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  vendorTitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 14,
  },
  datesRow: {
    gap: 8,
    paddingRight: 20,
  },
  dateCard: {
    width: 56,
    height: 72,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dateDay: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  dateNum: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  slotGroup: {
    marginBottom: 20,
  },
  slotGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  slotGroupTitle: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  slotText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    borderTopWidth: 1,
    gap: 12,
  },
  bookingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryLabel: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  summaryTime: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  summaryFee: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  confirmButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
});
