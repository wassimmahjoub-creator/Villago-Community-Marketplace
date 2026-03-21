import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const PLATFORM_FEE_PERCENT = 8;

export default function CheckoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();

  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const fetchEvent = useCallback(async () => {
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL(`/api/events/${id}`, base);
      url.searchParams.set('_t', Date.now().toString());
      const res = await fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: 'no-store' as any,
      });
      if (res.ok) {
        const json = await res.json();
        setEvent(json.event);
        if (json.myAttendee?.status === 'going') {
          router.replace({ pathname: '/events/[id]', params: { id: id! } });
          return;
        }
      }
    } catch {} finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);

  const handlePurchase = async () => {
    if (!currentUser) {
      Alert.alert('Sign In Required', 'Please sign in to purchase a ticket.');
      return;
    }
    setPurchasing(true);
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL(`/api/events/${id}/create-checkout`, base);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.checkoutUrl) {
          if (Platform.OS === 'web') {
            window.location.href = json.checkoutUrl;
          } else {
            await WebBrowser.openBrowserAsync(json.checkoutUrl);
            fetchEvent();
          }
        }
      } else {
        const json = await res.json();
        Alert.alert('Error', json.message || 'Could not start checkout.');
      }
    } catch (e) {
      console.error('Checkout error:', e);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.textSecondary, fontFamily: 'Inter_500Medium' }}>Event not found</Text>
      </View>
    );
  }

  const price = event.price || 0;
  const platformFee = Math.round(price * PLATFORM_FEE_PERCENT) / 100;
  const total = price;
  const date = new Date(event.date);
  const dateStr = date.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.header, { paddingTop: insets.top + webTop + 12, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]}>Checkout</Text>
        <Feather name="lock" size={16} color={Colors.success} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 120 }]} showsVerticalScrollIndicator={false}>
        <View style={[s.eventCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[s.dateBadge, { backgroundColor: Colors.primary }]}>
            <Text style={s.dateMonth}>{date.toLocaleDateString('en-CA', { month: 'short' }).toUpperCase()}</Text>
            <Text style={s.dateDay}>{date.getDate()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.eventTitle, { color: theme.text }]}>{event.title}</Text>
            <View style={s.eventMeta}>
              <Feather name="calendar" size={12} color={theme.textTertiary} />
              <Text style={[s.eventMetaText, { color: theme.textSecondary }]}>{dateStr} at {timeStr}</Text>
            </View>
            {event.location && (
              <View style={s.eventMeta}>
                <Feather name="map-pin" size={12} color={theme.textTertiary} />
                <Text style={[s.eventMetaText, { color: theme.textSecondary }]}>{event.location}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={[s.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Attendee</Text>
          <View style={s.attendeeRow}>
            <View style={[s.avatarCircle, { backgroundColor: Colors.primary + '20' }]}>
              <Text style={{ fontFamily: 'Inter_600SemiBold', color: Colors.primary, fontSize: 16 }}>
                {(currentUser?.name || 'U')[0].toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={[s.attendeeName, { color: theme.text }]}>{currentUser?.name || 'Guest'}</Text>
              <Text style={[s.attendeeEmail, { color: theme.textSecondary }]}>{currentUser?.email}</Text>
            </View>
          </View>
        </View>

        <View style={[s.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[s.sectionTitle, { color: theme.text }]}>Order Summary</Text>
          <View style={s.lineItem}>
            <Text style={[s.lineLabel, { color: theme.textSecondary }]}>Event Ticket x 1</Text>
            <Text style={[s.lineValue, { color: theme.text }]}>${price.toFixed(2)}</Text>
          </View>
          <View style={s.lineItem}>
            <Text style={[s.lineLabel, { color: theme.textTertiary }]}>Service fee</Text>
            <Text style={[s.lineValue, { color: theme.textTertiary }]}>Included</Text>
          </View>
          <View style={[s.divider, { backgroundColor: theme.border }]} />
          <View style={s.lineItem}>
            <Text style={[s.totalLabel, { color: theme.text }]}>Total</Text>
            <Text style={[s.totalValue, { color: Colors.primary }]}>${total.toFixed(2)}</Text>
          </View>
        </View>

        {event.refundDeadlineHours > 0 && (
          <View style={[s.refundInfo, { backgroundColor: Colors.success + '10', borderColor: Colors.success + '30' }]}>
            <Feather name="shield" size={16} color={Colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={[s.refundTitle, { color: Colors.success }]}>Refund Protection</Text>
              <Text style={[s.refundDesc, { color: theme.textSecondary }]}>
                Cancel up to {event.refundDeadlineHours} hours before the event for a full refund.
              </Text>
            </View>
          </View>
        )}
        {event.refundDeadlineHours === 0 && (
          <View style={[s.refundInfo, { backgroundColor: '#F59E0B15', borderColor: '#F59E0B30' }]}>
            <Feather name="alert-triangle" size={16} color="#F59E0B" />
            <Text style={[s.refundDesc, { color: theme.textSecondary, flex: 1 }]}>
              This event has a no-refund policy. All sales are final.
            </Text>
          </View>
        )}

        <View style={[s.section, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={s.securityRow}>
            <Feather name="lock" size={14} color={Colors.success} />
            <Text style={[s.securityText, { color: theme.textSecondary }]}>Secure payment powered by Stripe</Text>
          </View>
          <View style={s.securityRow}>
            <Feather name="mail" size={14} color={Colors.secondary} />
            <Text style={[s.securityText, { color: theme.textSecondary }]}>Confirmation email with receipt will be sent to {currentUser?.email}</Text>
          </View>
          <View style={s.securityRow}>
            <MaterialCommunityIcons name="ticket-confirmation" size={14} color={Colors.accent} />
            <Text style={[s.securityText, { color: theme.textSecondary }]}>Your ticket code will appear after payment</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[s.bottomBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 10) }]}>
        <View style={s.bottomInfo}>
          <Text style={[s.bottomTotal, { color: theme.text }]}>Total</Text>
          <Text style={[s.bottomPrice, { color: Colors.primary }]}>${total.toFixed(2)}</Text>
        </View>
        <Pressable
          onPress={handlePurchase}
          disabled={purchasing}
          style={({ pressed }) => [s.payBtn, { opacity: purchasing ? 0.7 : pressed ? 0.9 : 1 }]}
        >
          <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={s.payBtnGradient}>
            {purchasing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="credit-card" size={18} color="#fff" />
                <Text style={s.payBtnText}>Pay Now</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  content: { padding: 16, gap: 14 },
  eventCard: { borderRadius: 16, borderWidth: 1, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' },
  dateBadge: { width: 56, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateMonth: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: '#fff', opacity: 0.9 },
  dateDay: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#fff', marginTop: -2 },
  eventTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', lineHeight: 22 },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  eventMetaText: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  section: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  attendeeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  attendeeName: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  attendeeEmail: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  lineItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  lineLabel: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  lineValue: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  divider: { height: 1, marginVertical: 8 },
  totalLabel: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  totalValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  refundInfo: { borderRadius: 14, borderWidth: 1, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  refundTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  refundDesc: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  securityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  securityText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1, lineHeight: 18 },
  bottomBar: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 14, flexDirection: 'row', alignItems: 'center', gap: 16 },
  bottomInfo: { gap: 2 },
  bottomTotal: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  bottomPrice: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  payBtn: { flex: 1 },
  payBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 14 },
  payBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
