import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

export default function MyTicketsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const fetchTickets = useCallback(async () => {
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL('/api/events/my-tickets', base);
      const res = await globalThis.fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const json = await res.json();
        setTickets(json.tickets || []);
      } else {
        console.error('Tickets fetch failed:', res.status);
      }
    } catch (err) {
      console.error('Tickets fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const upcoming = tickets.filter(t => new Date(t.eventDate) >= new Date() && t.status !== 'canceled');
  const past = tickets.filter(t => new Date(t.eventDate) < new Date() || t.status === 'canceled');
  const totalSpent = tickets.filter(t => t.paymentStatus === 'completed').reduce((sum, t) => sum + (t.paidAmount || 0), 0);

  const renderTicket = ({ item }: { item: any }) => {
    const date = new Date(item.eventDate);
    const month = date.toLocaleDateString('en-CA', { month: 'short' }).toUpperCase();
    const day = date.getDate();
    const isPaid = item.paymentStatus === 'completed' && item.paidAmount > 0;
    const isCanceled = item.status === 'canceled';
    const isPast = date < new Date();

    return (
      <Pressable
        style={[s.ticketCard, { backgroundColor: theme.surface, borderColor: isCanceled ? Colors.error + '30' : theme.border, opacity: isCanceled ? 0.6 : 1 }]}
        onPress={() => router.push({ pathname: '/events/[id]', params: { id: item.eventId } })}
      >
        <View style={[s.dateBadge, { backgroundColor: isCanceled ? theme.textTertiary + '15' : isPast ? theme.textTertiary + '15' : Colors.primary + '12' }]}>
          <Text style={[s.dateMonth, { color: isCanceled ? theme.textTertiary : isPast ? theme.textTertiary : Colors.primary }]}>{month}</Text>
          <Text style={[s.dateDay, { color: isCanceled ? theme.textTertiary : isPast ? theme.textTertiary : Colors.primary }]}>{day}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <View style={s.titleRow}>
            <Text style={[s.eventTitle, { color: theme.text }]} numberOfLines={1}>{item.eventTitle}</Text>
            {isCanceled && (
              <View style={[s.statusPill, { backgroundColor: Colors.error + '15' }]}>
                <Text style={[s.statusText, { color: Colors.error }]}>Canceled</Text>
              </View>
            )}
            {item.checkedIn && !isCanceled && (
              <View style={[s.statusPill, { backgroundColor: Colors.success + '15' }]}>
                <Text style={[s.statusText, { color: Colors.success }]}>Attended</Text>
              </View>
            )}
          </View>

          {item.eventLocation && (
            <View style={s.metaRow}>
              <Feather name="map-pin" size={11} color={theme.textTertiary} />
              <Text style={[s.metaText, { color: theme.textSecondary }]} numberOfLines={1}>{item.eventLocation}</Text>
            </View>
          )}

          <View style={s.bottomRow}>
            <View style={s.ticketCodeWrap}>
              <MaterialCommunityIcons name="ticket-outline" size={12} color={theme.textTertiary} />
              <Text style={[s.ticketCodeText, { color: theme.textTertiary }]}>{item.ticketCode}</Text>
            </View>
            {isPaid ? (
              <View style={[s.paidBadge, { backgroundColor: Colors.primary + '12' }]}>
                <Text style={[s.paidText, { color: Colors.primary }]}>Paid ${item.paidAmount.toFixed(2)}</Text>
              </View>
            ) : (
              <View style={[s.paidBadge, { backgroundColor: Colors.success + '12' }]}>
                <Text style={[s.paidText, { color: Colors.success }]}>Free RSVP</Text>
              </View>
            )}
          </View>
        </View>

        <Feather name="chevron-right" size={16} color={theme.textTertiary} />
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={[s.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.header, { paddingTop: insets.top + webTop + 12, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]}>My Tickets</Text>
        <View style={{ width: 28 }} />
      </View>

      {totalSpent > 0 && (
        <View style={[s.summaryBar, { backgroundColor: theme.surfaceSecondary }]}>
          <View style={s.summaryItem}>
            <Text style={[s.summaryVal, { color: theme.text }]}>{tickets.length}</Text>
            <Text style={[s.summaryLabel, { color: theme.textSecondary }]}>Events</Text>
          </View>
          <View style={[s.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={s.summaryItem}>
            <Text style={[s.summaryVal, { color: Colors.primary }]}>${totalSpent.toFixed(2)}</Text>
            <Text style={[s.summaryLabel, { color: theme.textSecondary }]}>Total Spent</Text>
          </View>
          <View style={[s.summaryDivider, { backgroundColor: theme.border }]} />
          <View style={s.summaryItem}>
            <Text style={[s.summaryVal, { color: Colors.success }]}>{upcoming.length}</Text>
            <Text style={[s.summaryLabel, { color: theme.textSecondary }]}>Upcoming</Text>
          </View>
        </View>
      )}

      {tickets.length === 0 ? (
        <View style={s.emptyWrap}>
          <MaterialCommunityIcons name="ticket-outline" size={48} color={theme.textTertiary} />
          <Text style={[s.emptyTitle, { color: theme.text }]}>No tickets yet</Text>
          <Text style={[s.emptyBody, { color: theme.textSecondary }]}>Browse events and RSVP or purchase tickets to see them here.</Text>
          <Pressable onPress={() => router.push('/(tabs)')} style={[s.browseBtn, { backgroundColor: Colors.primary }]}>
            <Feather name="search" size={16} color="#fff" />
            <Text style={s.browseBtnText}>Browse Events</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={[...upcoming, ...past]}
          keyExtractor={item => item.id.toString()}
          renderItem={renderTicket}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchTickets(); }} tintColor={Colors.primary} colors={[Colors.primary]} />
          }
          ListHeaderComponent={upcoming.length > 0 ? (
            <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>UPCOMING ({upcoming.length})</Text>
          ) : null}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  summaryBar: { flexDirection: 'row', margin: 16, marginBottom: 0, borderRadius: 14, padding: 16 },
  summaryItem: { flex: 1, alignItems: 'center', gap: 2 },
  summaryVal: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  summaryLabel: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  summaryDivider: { width: 1, marginVertical: 4 },
  ticketCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  dateBadge: { width: 48, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dateMonth: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  dateDay: { fontSize: 22, fontFamily: 'Inter_700Bold', marginTop: -2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eventTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', flex: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaText: { fontSize: 12, fontFamily: 'Inter_400Regular', flex: 1 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  ticketCodeWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ticketCodeText: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  paidBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  paidText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  sectionLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5, marginBottom: 4 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', marginTop: 12 },
  emptyBody: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
  browseBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 16 },
  browseBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
