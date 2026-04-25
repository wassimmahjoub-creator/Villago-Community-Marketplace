import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

export default function CheckoutSuccessScreen() {
  const { event_id, session_id } = useLocalSearchParams<{ event_id: string; session_id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [ticket, setTicket] = useState<any>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    const confirmPayment = async () => {
      try {
        const token = await getAuthToken();
        const base = getApiUrl();
        if (session_id && event_id) {
          const url = new URL(`/api/events/${event_id}/confirm-payment`, base);
          const res = await fetch(url.toString(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ sessionId: session_id }),
          });
          if (res.ok) {
            const json = await res.json();
            setTicket(json.attendee);
            setEventData(json.event);
          }
        }
      } catch {} finally {
        setLoading(false);
      }
    };
    confirmPayment();
  }, [event_id, session_id]);

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={[s.loadText, { color: theme.textSecondary }]}>Confirming your payment...</Text>
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.content, { paddingTop: insets.top + webTop + 40 }]}>
        <LinearGradient colors={[Colors.success + '20', Colors.success + '08']} style={s.successIcon}>
          <Feather name="check-circle" size={56} color={Colors.success} />
        </LinearGradient>

        <Text style={[s.title, { color: theme.text }]}>Payment Successful!</Text>
        <Text style={[s.subtitle, { color: theme.textSecondary }]}>
          Your ticket has been confirmed. A confirmation email with your receipt has been sent.
        </Text>

        {ticket && (
          <View style={[s.ticketCard, { backgroundColor: theme.surface, borderColor: Colors.success + '40' }]}>
            <MaterialCommunityIcons name="ticket-confirmation" size={32} color={Colors.success} />
            <Text style={[s.ticketLabel, { color: theme.textSecondary }]}>Your Ticket Code</Text>
            <Text style={[s.ticketCode, { color: theme.text }]}>{ticket.ticketCode}</Text>
            {eventData && (
              <>
                <View style={[s.ticketDivider, { backgroundColor: theme.border }]} />
                <Text style={[s.eventName, { color: theme.text }]}>{eventData.title}</Text>
                <Text style={[s.eventDetail, { color: theme.textSecondary }]}>
                  {new Date(eventData.date).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' })}
                  {eventData.location ? ` \u2022 ${eventData.location}` : ''}
                </Text>
                <Text style={[s.paidAmount, { color: Colors.primary }]}>Paid ${ticket.paidAmount?.toFixed(2)}</Text>
              </>
            )}
          </View>
        )}

        <View style={s.actions}>
          <Pressable
            onPress={() => router.push({ pathname: '/events/[id]', params: { id: event_id || '' } })}
            style={[s.primaryBtn, { backgroundColor: Colors.primary }]}
          >
            <Feather name="eye" size={16} color="#fff" />
            <Text style={s.primaryBtnText}>View Event</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/events/tickets')}
            style={[s.secondaryBtn, { borderColor: theme.border }]}
          >
            <MaterialCommunityIcons name="ticket-outline" size={16} color={theme.text} />
            <Text style={[s.secondaryBtnText, { color: theme.text }]}>My Tickets</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)')}>
            <Text style={[s.linkText, { color: Colors.primary }]}>Back to Home</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  loadText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  content: { flex: 1, alignItems: 'center', padding: 24 },
  successIcon: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  ticketCard: { width: '100%', borderRadius: 20, borderWidth: 2, padding: 24, alignItems: 'center', gap: 6, marginBottom: 28 },
  ticketLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', letterSpacing: 1 },
  ticketCode: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: 3 },
  ticketDivider: { width: '80%', height: 1, marginVertical: 12 },
  eventName: { fontSize: 16, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  eventDetail: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: 2 },
  paidAmount: { fontSize: 18, fontFamily: 'Inter_700Bold', marginTop: 8 },
  actions: { width: '100%', gap: 10, alignItems: 'center' },
  primaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 50, borderRadius: 14 },
  primaryBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 50, borderRadius: 14, borderWidth: 1 },
  secondaryBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  linkText: { fontSize: 14, fontFamily: 'Inter_500Medium', marginTop: 8 },
});
