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

export default function MyEventsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const fetchMyEvents = useCallback(async () => {
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL('/api/events/mine', base);
      const res = await fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const json = await res.json();
        setEvents(json.events || []);
      }
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchMyEvents(); }, [fetchMyEvents]);

  const upcoming = events.filter(e => new Date(e.date) >= new Date() && e.status !== 'canceled');
  const past = events.filter(e => new Date(e.date) < new Date() || e.status === 'canceled');

  const renderEvent = ({ item }: { item: any }) => {
    const date = new Date(item.date);
    const month = date.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
    const day = date.getDate();
    const isFree = !item.price || item.price === 0;
    const isPast = date < new Date() || item.status === 'canceled';
    const revenue = item.totalRevenue || 0;
    const feePercent = item.platformFeePercent || 8;
    const organizerRevenue = Math.round(revenue * (1 - feePercent / 100) * 100) / 100;

    return (
      <Pressable
        style={[s.eventCard, { backgroundColor: theme.surface, borderColor: theme.border, opacity: isPast ? 0.7 : 1 }]}
        onPress={() => router.push({ pathname: '/events/manage/[id]' as any, params: { id: item.id } })}
      >
        <View style={[s.dateBadge, { backgroundColor: isPast ? theme.textTertiary + '20' : Colors.primary + '15' }]}>
          <Text style={[s.dateMonth, { color: isPast ? theme.textTertiary : Colors.primary }]}>{month}</Text>
          <Text style={[s.dateDay, { color: isPast ? theme.textTertiary : Colors.primary }]}>{day}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.titleRow}>
            <Text style={[s.eventTitle, { color: theme.text }]} numberOfLines={1}>{item.title}</Text>
            {item.status === 'canceled' && (
              <View style={[s.statusPill, { backgroundColor: Colors.error + '15' }]}>
                <Text style={[s.statusText, { color: Colors.error }]}>Canceled</Text>
              </View>
            )}
          </View>
          <View style={s.statsRow}>
            <View style={s.stat}>
              <Feather name="users" size={12} color={theme.textTertiary} />
              <Text style={[s.statText, { color: theme.textSecondary }]}>{item.attendeeCount || 0}{item.maxCapacity ? `/${item.maxCapacity}` : ''}</Text>
            </View>
            {!isFree && (
              <View style={s.stat}>
                <Feather name="dollar-sign" size={12} color={Colors.success} />
                <Text style={[s.statText, { color: Colors.success }]}>£{organizerRevenue.toFixed(0)} earned</Text>
              </View>
            )}
            <View style={[s.pricePill, { backgroundColor: isFree ? Colors.success + '15' : Colors.primary + '12' }]}>
              <Text style={[s.priceText, { color: isFree ? Colors.success : Colors.primary }]}>{isFree ? 'Free' : `£${item.price}`}</Text>
            </View>
          </View>
        </View>
        <Feather name="chevron-right" size={18} color={theme.textTertiary} />
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={[s.loadWrap, { backgroundColor: theme.background }]}>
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
        <Text style={[s.headerTitle, { color: theme.text }]}>My Events</Text>
        <Pressable onPress={() => router.push('/events/create')} style={[s.newBtn, { backgroundColor: Colors.primary }]}>
          <Feather name="plus" size={16} color="#fff" />
        </Pressable>
      </View>

      {events.length === 0 ? (
        <View style={s.emptyWrap}>
          <MaterialCommunityIcons name="calendar-blank" size={48} color={theme.textTertiary} />
          <Text style={[s.emptyTitle, { color: theme.text }]}>No events yet</Text>
          <Text style={[s.emptyBody, { color: theme.textSecondary }]}>Host your first community event</Text>
          <Pressable onPress={() => router.push('/events/create')} style={[s.createBtn, { backgroundColor: Colors.primary }]}>
            <Feather name="plus" size={16} color="#fff" />
            <Text style={s.createBtnText}>Create Event</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={[...upcoming, ...past]}
          keyExtractor={item => item.id.toString()}
          renderItem={renderEvent}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchMyEvents(); }} tintColor={Colors.primary} colors={[Colors.primary]} />
          }
          ListHeaderComponent={upcoming.length > 0 && past.length > 0 ? (
            <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Upcoming ({upcoming.length})</Text>
          ) : null}
          stickyHeaderIndices={[]}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  newBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  eventCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  dateBadge: { width: 48, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dateMonth: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  dateDay: { fontSize: 22, fontFamily: 'Inter_700Bold', marginTop: -2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eventTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', flex: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  pricePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  priceText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  sectionLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', marginTop: 12 },
  emptyBody: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 16 },
  createBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
