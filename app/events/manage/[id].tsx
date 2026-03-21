import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  TextInput,
  Alert,
  FlatList,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

type Tab = 'overview' | 'attendees' | 'edit';

export default function ManageEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [event, setEvent] = useState<any>(null);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [attendeeCount, setAttendeeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');
  const [saving, setSaving] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCapacity, setEditCapacity] = useState('');

  const webTop = Platform.OS === 'web' ? 67 : 0;

  const authHeaders = async () => {
    const token = await getAuthToken();
    return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
  };

  const fetchEvent = useCallback(async () => {
    try {
      const headers = await authHeaders();
      const base = getApiUrl();
      const res = await fetch(new URL(`/api/events/${id}`, base).toString(), { headers });
      if (res.ok) {
        const json = await res.json();
        setEvent(json.event);
        setAttendeeCount(json.attendeeCount);
        setEditTitle(json.event.title);
        setEditDesc(json.event.description || '');
        setEditLocation(json.event.location || '');
        setEditAddress(json.event.address || '');
        setEditPrice(json.event.price?.toString() || '0');
        setEditCapacity(json.event.maxCapacity?.toString() || '');
      }
    } catch {} finally { setLoading(false); }
  }, [id]);

  const fetchAttendees = useCallback(async () => {
    try {
      const headers = await authHeaders();
      const base = getApiUrl();
      const res = await fetch(new URL(`/api/events/${id}/attendees`, base).toString(), { headers });
      if (res.ok) {
        const json = await res.json();
        setAttendees(json.attendees || []);
      }
    } catch {}
  }, [id]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);
  useEffect(() => { if (tab === 'attendees') fetchAttendees(); }, [tab, fetchAttendees]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = await authHeaders();
      const base = getApiUrl();
      const res = await fetch(new URL(`/api/events/${id}`, base).toString(), {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDesc.trim(),
          location: editLocation.trim(),
          address: editAddress.trim(),
          price: editPrice,
          maxCapacity: editCapacity || null,
        }),
      });
      if (res.ok) {
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        fetchEvent();
        setTab('overview');
      } else {
        const json = await res.json();
        Alert.alert('Error', json.message || 'Failed to save.');
      }
    } catch {} finally { setSaving(false); }
  };

  const handleCancel = () => {
    Alert.alert('Cancel Event', 'This will mark the event as canceled. Attendees with paid tickets may request refunds.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Event', style: 'destructive', onPress: async () => {
          try {
            const headers = await authHeaders();
            const base = getApiUrl();
            await fetch(new URL(`/api/events/${id}`, base).toString(), {
              method: 'PATCH', headers,
              body: JSON.stringify({ status: 'canceled' }),
            });
            fetchEvent();
          } catch {}
        }
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert('Delete Event', 'This permanently deletes the event and all attendee records. This cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            const headers = await authHeaders();
            const base = getApiUrl();
            await fetch(new URL(`/api/events/${id}`, base).toString(), { method: 'DELETE', headers });
            router.back();
          } catch {}
        }
      },
    ]);
  };

  const handleCheckin = async (attendeeId: number) => {
    try {
      const headers = await authHeaders();
      const base = getApiUrl();
      await fetch(new URL(`/api/events/${id}/checkin`, base).toString(), {
        method: 'POST', headers,
        body: JSON.stringify({ attendeeId }),
      });
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      fetchAttendees();
    } catch {}
  };

  if (loading) {
    return <View style={[s.loadWrap, { backgroundColor: theme.background }]}><ActivityIndicator size="large" color={Colors.primary} /></View>;
  }

  if (!event) {
    return <View style={[s.loadWrap, { backgroundColor: theme.background }]}><Text style={{ color: theme.textSecondary }}>Event not found</Text></View>;
  }

  const isFree = !event.price || event.price === 0;
  const revenue = event.totalRevenue || 0;
  const feePercent = event.platformFeePercent || 8;
  const platformFees = Math.round(revenue * feePercent) / 100;
  const organizerRevenue = Math.round((revenue - platformFees) * 100) / 100;
  const goingAttendees = attendees.filter(a => a.status === 'going');
  const checkedInCount = goingAttendees.filter(a => a.checkedIn).length;

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.header, { paddingTop: insets.top + webTop + 12, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]} numberOfLines={1}>{event.title}</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={[s.tabBar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        {(['overview', 'attendees', 'edit'] as Tab[]).map(t => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[s.tabBtn, tab === t && { borderBottomColor: Colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[s.tabText, { color: tab === t ? Colors.primary : theme.textSecondary }]}>
              {t === 'overview' ? 'Overview' : t === 'attendees' ? `Attendees (${attendeeCount})` : 'Edit'}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'overview' && (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
          {event.status === 'canceled' && (
            <View style={[s.banner, { backgroundColor: Colors.error + '15' }]}>
              <Feather name="x-circle" size={16} color={Colors.error} />
              <Text style={[s.bannerText, { color: Colors.error }]}>Event canceled</Text>
            </View>
          )}

          <View style={[s.statsGrid]}>
            <View style={[s.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Feather name="users" size={20} color={Colors.primary} />
              <Text style={[s.statVal, { color: theme.text }]}>{attendeeCount}</Text>
              <Text style={[s.statLbl, { color: theme.textSecondary }]}>Attendees</Text>
            </View>
            <View style={[s.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Feather name="check-circle" size={20} color={Colors.success} />
              <Text style={[s.statVal, { color: theme.text }]}>{event.ticketsSold || 0}</Text>
              <Text style={[s.statLbl, { color: theme.textSecondary }]}>Tickets Sold</Text>
            </View>
          </View>

          {!isFree && (
            <View style={[s.revenueCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[s.revTitle, { color: theme.text }]}>Revenue</Text>
              <View style={s.revRow}>
                <Text style={[s.revLabel, { color: theme.textSecondary }]}>Total collected</Text>
                <Text style={[s.revVal, { color: theme.text }]}>${revenue.toFixed(2)}</Text>
              </View>
              <View style={s.revRow}>
                <Text style={[s.revLabel, { color: theme.textSecondary }]}>Platform fee ({feePercent}%)</Text>
                <Text style={[s.revVal, { color: Colors.error }]}>-${platformFees.toFixed(2)}</Text>
              </View>
              <View style={[s.revDivider, { backgroundColor: theme.border }]} />
              <View style={s.revRow}>
                <Text style={[s.revLabel, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Your earnings</Text>
                <Text style={[s.revVal, { color: Colors.success, fontFamily: 'Inter_700Bold', fontSize: 18 }]}>${organizerRevenue.toFixed(2)}</Text>
              </View>
            </View>
          )}

          <View style={[s.detailCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.detailRow}>
              <Feather name="calendar" size={14} color={theme.textTertiary} />
              <Text style={[s.detailText, { color: theme.text }]}>{new Date(event.date).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
            </View>
            {event.location && (
              <View style={s.detailRow}>
                <Feather name="map-pin" size={14} color={theme.textTertiary} />
                <Text style={[s.detailText, { color: theme.text }]}>{event.location}</Text>
              </View>
            )}
            <View style={s.detailRow}>
              <Feather name="tag" size={14} color={theme.textTertiary} />
              <Text style={[s.detailText, { color: theme.text }]}>{isFree ? 'Free event' : `$${event.price} per ticket`}</Text>
            </View>
            {event.maxCapacity && (
              <View style={s.detailRow}>
                <Feather name="users" size={14} color={theme.textTertiary} />
                <Text style={[s.detailText, { color: theme.text }]}>Capacity: {event.maxCapacity}</Text>
              </View>
            )}
          </View>

          <View style={s.actionGroup}>
            <Pressable onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })} style={[s.actionRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Feather name="eye" size={16} color={Colors.primary} />
              <Text style={[s.actionLabel, { color: theme.text }]}>View Public Page</Text>
              <Feather name="chevron-right" size={16} color={theme.textTertiary} />
            </Pressable>
            {event.status !== 'canceled' && (
              <Pressable onPress={handleCancel} style={[s.actionRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Feather name="x-circle" size={16} color={Colors.error} />
                <Text style={[s.actionLabel, { color: Colors.error }]}>Cancel Event</Text>
                <Feather name="chevron-right" size={16} color={theme.textTertiary} />
              </Pressable>
            )}
            <Pressable onPress={handleDelete} style={[s.actionRow, { backgroundColor: theme.surface, borderColor: Colors.error + '30' }]}>
              <Feather name="trash-2" size={16} color={Colors.error} />
              <Text style={[s.actionLabel, { color: Colors.error }]}>Delete Event</Text>
              <Feather name="chevron-right" size={16} color={theme.textTertiary} />
            </Pressable>
          </View>
        </ScrollView>
      )}

      {tab === 'attendees' && (
        <View style={{ flex: 1 }}>
          {goingAttendees.length > 0 && (
            <View style={[s.checkinBar, { backgroundColor: theme.surfaceSecondary }]}>
              <MaterialCommunityIcons name="qrcode-scan" size={16} color={Colors.primary} />
              <Text style={[s.checkinBarText, { color: theme.text }]}>{checkedInCount}/{goingAttendees.length} checked in</Text>
            </View>
          )}
          <FlatList
            data={attendees}
            keyExtractor={item => item.id.toString()}
            contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: insets.bottom + 40 }}
            ListEmptyComponent={
              <View style={s.emptyWrap}>
                <Feather name="user-x" size={32} color={theme.textTertiary} />
                <Text style={[s.emptyText, { color: theme.textSecondary }]}>No attendees yet</Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[s.attendeeCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={[s.avatar, { backgroundColor: Colors.primary + '20' }]}>
                  <Text style={{ fontFamily: 'Inter_600SemiBold', color: Colors.primary, fontSize: 14 }}>
                    {(item.userName || 'U')[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.attendeeName, { color: theme.text }]}>{item.userName}</Text>
                  <View style={s.attendeeMeta}>
                    {item.status === 'canceled' ? (
                      <Text style={{ fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.error }}>Canceled</Text>
                    ) : item.status === 'waitlisted' ? (
                      <Text style={{ fontSize: 11, fontFamily: 'Inter_500Medium', color: '#F59E0B' }}>Waitlisted</Text>
                    ) : (
                      <Text style={{ fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.success }}>
                        {item.paymentStatus === 'completed' ? `Paid $${item.paidAmount}` : 'RSVP'}
                      </Text>
                    )}
                    <Text style={{ fontSize: 10, color: theme.textTertiary }}>{item.ticketCode}</Text>
                  </View>
                </View>
                {item.status === 'going' && (
                  <Pressable
                    onPress={() => !item.checkedIn && handleCheckin(item.id)}
                    style={[s.checkinBtn, {
                      backgroundColor: item.checkedIn ? Colors.success + '15' : theme.surfaceSecondary,
                      borderColor: item.checkedIn ? Colors.success : theme.border,
                    }]}
                  >
                    <Feather name={item.checkedIn ? 'check-circle' : 'circle'} size={14} color={item.checkedIn ? Colors.success : theme.textTertiary} />
                    <Text style={{ fontSize: 11, fontFamily: 'Inter_500Medium', color: item.checkedIn ? Colors.success : theme.textSecondary }}>
                      {item.checkedIn ? 'In' : 'Check In'}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          />
        </View>
      )}

      {tab === 'edit' && (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={[s.editCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Title</Text>
            <TextInput
              style={[s.editInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editTitle}
              onChangeText={setEditTitle}
              maxLength={100}
            />
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Location</Text>
            <TextInput
              style={[s.editInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editLocation}
              onChangeText={setEditLocation}
            />
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Address</Text>
            <TextInput
              style={[s.editInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editAddress}
              onChangeText={setEditAddress}
            />
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Ticket Price ($)</Text>
            <TextInput
              style={[s.editInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editPrice}
              onChangeText={setEditPrice}
              keyboardType="decimal-pad"
            />
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Max Capacity</Text>
            <TextInput
              style={[s.editInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editCapacity}
              onChangeText={setEditCapacity}
              keyboardType="number-pad"
              placeholder="Leave empty for unlimited"
              placeholderTextColor={theme.textTertiary}
            />
            <Text style={[s.editLabel, { color: theme.textSecondary }]}>Description</Text>
            <TextInput
              style={[s.editTextarea, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              value={editDesc}
              onChangeText={setEditDesc}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
          </View>
          <Pressable onPress={handleSave} disabled={saving} style={[s.saveBtn, { backgroundColor: Colors.primary, opacity: saving ? 0.7 : 1 }]}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Save Changes</Text>}
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, paddingHorizontal: 8 },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  scroll: { padding: 16, gap: 14 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10 },
  bannerText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 16, alignItems: 'center', gap: 6 },
  statVal: { fontSize: 28, fontFamily: 'Inter_700Bold' },
  statLbl: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  revenueCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  revTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  revRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  revLabel: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  revVal: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  revDivider: { height: 1, marginVertical: 4 },
  detailCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  actionGroup: { gap: 8 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 14 },
  actionLabel: { flex: 1, fontSize: 14, fontFamily: 'Inter_500Medium' },
  checkinBar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, margin: 16, marginBottom: 0, borderRadius: 10 },
  checkinBarText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  attendeeCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, padding: 12, gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  attendeeName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  attendeeMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  checkinBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  editCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 4 },
  editLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', marginTop: 10, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  editInput: { height: 44, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 14, fontFamily: 'Inter_400Regular' },
  editTextarea: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingTop: 10, fontSize: 14, fontFamily: 'Inter_400Regular', minHeight: 100 },
  saveBtn: { height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
