import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
  Share,
  Modal,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const PLATFORM_FEE = 8;

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();

  const [event, setEvent] = useState<any>(null);
  const [attendeeCount, setAttendeeCount] = useState(0);
  const [myAttendee, setMyAttendee] = useState<any>(null);
  const [attendeePreview, setAttendeePreview] = useState<Array<{ name: string; avatar: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showVendorPrompt, setShowVendorPrompt] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);
  const [aiRecs, setAiRecs] = useState<Array<{ vendorId: string; vendorName: string; reason: string; photoUrl: string | null; services: string[] }>>([]);
  const [aiRecsLoading, setAiRecsLoading] = useState(false);
  const vendorPromptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const isOwner = event?.creatorUserId === currentUser?.id;
  const isFree = !event?.price || event.price === 0;
  const spotsLeft = event?.maxCapacity ? event.maxCapacity - attendeeCount : null;
  const isFull = event?.maxCapacity && attendeeCount >= event.maxCapacity;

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
        setAttendeeCount(json.attendeeCount);
        setMyAttendee(json.myAttendee);
        if (json.attendeePreview) setAttendeePreview(json.attendeePreview);
      }
    } catch {} finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchEvent(); }, [fetchEvent]);

  useEffect(() => {
    return () => {
      if (vendorPromptTimer.current) clearTimeout(vendorPromptTimer.current);
    };
  }, []);

  const handleRsvp = async () => {
    setActionLoading(true);
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL(`/api/events/${id}/rsvp`, base);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        const rsvpData = await res.json();
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (rsvpData.attendee) {
          setMyAttendee(rsvpData.attendee);
          setAttendeeCount(prev => prev + 1);
        }
        await fetchEvent();
        setJustRegistered(true);
        if (vendorPromptTimer.current) clearTimeout(vendorPromptTimer.current);
        vendorPromptTimer.current = setTimeout(() => setShowVendorPrompt(true), 1500);
        setAiRecsLoading(true);
        try {
          const recRes = await globalThis.fetch(new URL('/api/ai/recommendations', base).toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ contextType: 'event_rsvp', context: { eventTitle: event?.title, eventCategory: event?.category, eventLocation: event?.location } }),
          });
          if (recRes.ok) {
            const recJson = await recRes.json();
            if (recJson.recommendations) setAiRecs(recJson.recommendations);
          }
        } catch {} finally { setAiRecsLoading(false); }
      } else {
        const json = await res.json();
        Alert.alert('RSVP Failed', json.message || 'Could not RSVP.');
      }
    } catch (e) {
      console.error('RSVP error:', e);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePurchase = async () => {
    setActionLoading(true);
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
        const { checkoutUrl } = await res.json();
        if (checkoutUrl) {
          if (Platform.OS === 'web') {
            window.location.href = checkoutUrl;
          } else {
            const { openBrowserAsync } = await import('expo-web-browser');
            await openBrowserAsync(checkoutUrl);
            await fetchEvent();
          }
        }
      } else {
        const json = await res.json();
        Alert.alert('Purchase Failed', json.message || 'Could not start checkout.');
      }
    } catch (e) {
      console.error('Purchase error:', e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    Alert.alert('Cancel Attendance', 'Are you sure you want to cancel?', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel', style: 'destructive', onPress: async () => {
          setActionLoading(true);
          try {
            const token = await getAuthToken();
            const base = getApiUrl();
            const url = new URL(`/api/events/${id}/cancel-rsvp`, base);
            const res = await fetch(url.toString(), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            });
            if (res.ok) {
              const json = await res.json();
              if (json.refundEligible) Alert.alert('Refund Initiated', 'Your payment will be refunded.');
              fetchEvent();
            }
          } catch {} finally { setActionLoading(false); }
        }
      },
    ]);
  };

  const handleShare = async () => {
    if (!event) return;
    const dateStr = new Date(event.date).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' });
    const message = `${event.title} - ${dateStr}${event.location ? ` at ${event.location}` : ''}${isFree ? ' (Free)' : ` (£${event.price})`}`;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({ title: event.title, text: message });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(message);
          Alert.alert('Copied', 'Event details copied to clipboard');
        }
      } else {
        await Share.share({ message });
      }
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {}
  };

  const vendorCategories: Record<string, string> = {
    'food-drink': 'Catering',
    'music-entertainment': 'Entertainment',
    'wellness': 'Wellness',
    'education': 'Education',
    'networking': 'Business',
    'cultural': 'Cultural Services',
    'sports': 'Sports & Fitness',
    'family': 'Family Services',
    'other': 'Services',
  };

  const getVendorSuggestionText = () => {
    if (!event) return '';
    const cat = event.category || 'other';
    const vendorType = vendorCategories[cat] || 'Services';
    return `Need ${vendorType.toLowerCase()} for your next event? Browse trusted vendors in your community.`;
  };

  if (loading) {
    return (
      <View style={[s.loadWrap, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[s.loadWrap, { backgroundColor: theme.background }]}>
        <Text style={[s.errorMsg, { color: theme.textSecondary }]}>Event not found</Text>
      </View>
    );
  }

  const date = new Date(event.date);
  const month = date.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
  const day = date.getDate();
  const dayName = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const timeStr = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const endTimeStr = event.endDate ? new Date(event.endDate).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;

  const isGoing = myAttendee?.status === 'going';
  const isWaitlisted = myAttendee?.status === 'waitlisted';
  const hasTicket = isGoing && myAttendee?.paymentStatus === 'completed';

  return (
    <View style={[s.container, { backgroundColor: theme.background }]}>
      <View style={[s.header, { paddingTop: insets.top + webTop + 12, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Feather name="arrow-left" size={22} color={theme.text} />
        </Pressable>
        <Text style={[s.headerTitle, { color: theme.text }]} numberOfLines={1}>Event Details</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable onPress={handleShare} hitSlop={8}>
            <Feather name="share" size={20} color={theme.textSecondary} />
          </Pressable>
          {isOwner && (
            <Pressable onPress={() => router.push({ pathname: '/events/manage/[id]' as any, params: { id: event.id } })}>
              <Feather name="settings" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 100 }]} showsVerticalScrollIndicator={false}>
        <View style={[s.heroCard, { backgroundColor: Colors.primary + '10' }]}>
          <View style={s.dateBadge}>
            <Text style={s.dateMonth}>{month}</Text>
            <Text style={s.dateDay}>{day}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.eventTitle, { color: theme.text }]}>{event.title}</Text>
            {event.organizerName && (
              <Text style={[s.organizer, { color: theme.textSecondary }]}>by {event.organizerName}</Text>
            )}
          </View>
        </View>

        {event.status === 'canceled' && (
          <View style={[s.statusBanner, { backgroundColor: Colors.error + '15' }]}>
            <Feather name="x-circle" size={16} color={Colors.error} />
            <Text style={[s.statusText, { color: Colors.error }]}>This event has been canceled</Text>
          </View>
        )}

        <View style={[s.infoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={s.infoRow}>
            <Feather name="calendar" size={16} color={Colors.primary} />
            <View>
              <Text style={[s.infoLabel, { color: theme.text }]}>{dayName}, {date.toLocaleDateString('en-GB', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
              <Text style={[s.infoSub, { color: theme.textSecondary }]}>{timeStr}{endTimeStr ? ` - ${endTimeStr}` : ''}</Text>
            </View>
          </View>
          {event.location && (
            <View style={s.infoRow}>
              <Feather name="map-pin" size={16} color={Colors.primary} />
              <View>
                <Text style={[s.infoLabel, { color: theme.text }]}>{event.location}</Text>
                {event.address && <Text style={[s.infoSub, { color: theme.textSecondary }]}>{event.address}</Text>}
              </View>
            </View>
          )}
          <View style={s.infoRow}>
            <Feather name="users" size={16} color={Colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[s.infoLabel, { color: theme.text }]}>{attendeeCount} attending</Text>
              {spotsLeft !== null && <Text style={[s.infoSub, { color: isFull ? Colors.error : theme.textSecondary }]}>{isFull ? 'Event is full' : `${spotsLeft} spots remaining`}</Text>}
              {attendeePreview.length > 0 && (
                <View style={s.attendeeRow}>
                  <View style={s.attendeeAvatars}>
                    {attendeePreview.slice(0, 5).map((a, i) => (
                      <View key={i} style={[s.attendeeAvatar, { marginLeft: i > 0 ? -8 : 0, zIndex: 5 - i, backgroundColor: Colors.primary + '20', borderColor: theme.surface }]}>
                        {a.avatar ? (
                          <Image source={{ uri: a.avatar }} style={s.attendeeImg} />
                        ) : (
                          <Text style={s.attendeeInitial}>{(a.name || '?')[0].toUpperCase()}</Text>
                        )}
                      </View>
                    ))}
                  </View>
                  {attendeeCount > 5 && (
                    <Text style={[s.attendeeMore, { color: theme.textTertiary }]}>+{attendeeCount - 5} more</Text>
                  )}
                </View>
              )}
            </View>
          </View>
          {event.category && (
            <View style={s.infoRow}>
              <MaterialCommunityIcons name="tag" size={16} color={theme.textSecondary} />
              <Text style={[s.infoLabel, { color: theme.text }]}>{event.category}</Text>
            </View>
          )}
        </View>

        {!isFree && (
          <View style={[s.priceCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.priceTitle, { color: theme.text }]}>Ticket</Text>
            <Text style={[s.priceAmount, { color: Colors.primary }]}>£{event.price.toFixed(2)}</Text>
            {event.refundDeadlineHours > 0 && (
              <Text style={[s.refundNote, { color: theme.textSecondary }]}>
                <Feather name="shield" size={11} color={theme.textTertiary} /> Refundable up to {event.refundDeadlineHours}h before event
              </Text>
            )}
            {event.refundDeadlineHours === 0 && (
              <Text style={[s.refundNote, { color: theme.textTertiary }]}>No refunds</Text>
            )}
          </View>
        )}

        {event.description && (
          <View style={[s.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.sectionLabel, { color: theme.text }]}>About</Text>
            <Text style={[s.desc, { color: theme.textSecondary }]}>{event.description}</Text>
          </View>
        )}

        {(event.contactEmail || event.contactPhone) && (
          <View style={[s.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[s.sectionLabel, { color: theme.text }]}>Contact</Text>
            {event.contactEmail && (
              <View style={s.contactRow}>
                <Feather name="mail" size={14} color={theme.textTertiary} />
                <Text style={[s.contactText, { color: theme.textSecondary }]}>{event.contactEmail}</Text>
              </View>
            )}
            {event.contactPhone && (
              <View style={s.contactRow}>
                <Feather name="phone" size={14} color={theme.textTertiary} />
                <Text style={[s.contactText, { color: theme.textSecondary }]}>{event.contactPhone}</Text>
              </View>
            )}
          </View>
        )}

        {(isGoing || hasTicket) && myAttendee?.ticketCode && (
          <View style={[s.ticketCard, { backgroundColor: Colors.success + '10', borderColor: Colors.success + '30' }]}>
            <MaterialCommunityIcons name="ticket-confirmation" size={28} color={Colors.success} />
            <Text style={[s.ticketTitle, { color: Colors.success }]}>{hasTicket ? 'Your Ticket' : 'Your RSVP'}</Text>
            <Text style={[s.ticketCode, { color: theme.text }]}>{myAttendee.ticketCode}</Text>
            <Text style={[s.ticketHint, { color: theme.textSecondary }]}>Show this code at the event</Text>
          </View>
        )}
      </ScrollView>

      {event.status !== 'canceled' && !isOwner && (
        <View style={[s.bottomBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 10) }]}>
          {isGoing ? (
            <View style={s.bottomRow}>
              <View style={[s.goingBadge, { backgroundColor: Colors.success + '15' }]}>
                <Feather name="check-circle" size={16} color={Colors.success} />
                <Text style={[s.goingText, { color: Colors.success }]}>{hasTicket ? 'Ticket Purchased' : 'Going'}</Text>
              </View>
              <Pressable onPress={handleCancel} style={[s.cancelBtn, { borderColor: Colors.error + '40' }]}>
                <Text style={{ color: Colors.error, fontFamily: 'Inter_500Medium', fontSize: 13 }}>Cancel</Text>
              </Pressable>
            </View>
          ) : isWaitlisted ? (
            <View style={[s.goingBadge, { backgroundColor: Colors.warning + '15', flex: 1, justifyContent: 'center' }]}>
              <Feather name="clock" size={16} color="#F59E0B" />
              <Text style={[s.goingText, { color: '#F59E0B' }]}>On Waitlist</Text>
            </View>
          ) : (
            <Pressable
              onPress={isFree ? handleRsvp : handlePurchase}
              disabled={actionLoading || (!!isFull && !isFree)}
              style={[s.actionBtn, { backgroundColor: (isFull && !isFree) ? theme.border : isFull ? '#F59E0B' : Colors.primary, opacity: actionLoading ? 0.7 : 1 }]}
            >
              {actionLoading ? (
                <ActivityIndicator color="#fff" />
              ) : isFull && isFree ? (
                <>
                  <Feather name="clock" size={18} color="#fff" />
                  <Text style={s.actionText}>Join Waitlist</Text>
                </>
              ) : isFull ? (
                <Text style={s.actionText}>Event Full</Text>
              ) : isFree ? (
                <>
                  <Feather name="check" size={18} color="#fff" />
                  <Text style={s.actionText}>RSVP - Free</Text>
                </>
              ) : (
                <>
                  <Feather name="credit-card" size={18} color="#fff" />
                  <Text style={s.actionText}>Buy Ticket - £{event.price.toFixed(2)}</Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      )}

      {justRegistered && (aiRecs.length > 0 || aiRecsLoading) && (
        <View style={{ paddingHorizontal: 20, paddingVertical: 12, backgroundColor: theme.background, borderTopWidth: 1, borderColor: theme.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <Feather name="zap" size={14} color={Colors.primary} />
            <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: theme.text }}>Recommended for You</Text>
          </View>
          {aiRecsLoading ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <View style={{ gap: 8 }}>
              {aiRecs.map((rec, i) => (
                <Pressable
                  key={i}
                  onPress={() => router.push({ pathname: '/vendor/[id]' as any, params: { id: rec.vendorId } })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: theme.border }}
                >
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary + '12', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.primary }}>
                      {(rec.vendorName || '?')[0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: theme.text }} numberOfLines={1}>{rec.vendorName}</Text>
                    <Text style={{ fontSize: 12, fontFamily: 'Inter_400Regular', color: theme.textSecondary, marginTop: 2 }} numberOfLines={1}>{rec.reason}</Text>
                  </View>
                  <Feather name="chevron-right" size={16} color={theme.textTertiary} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      <Modal visible={showVendorPrompt} transparent animationType="fade" onRequestClose={() => setShowVendorPrompt(false)}>
        <Pressable style={s.modalOverlay} onPress={() => setShowVendorPrompt(false)}>
          <View style={[s.vendorPromptCard, { backgroundColor: theme.surface }]}>
            <View style={[s.vendorPromptIcon, { backgroundColor: Colors.primary + '15' }]}>
              <MaterialCommunityIcons name="store-search" size={32} color={Colors.primary} />
            </View>
            <Text style={[s.vendorPromptTitle, { color: theme.text }]}>Find Vendors for Your Event</Text>
            <Text style={[s.vendorPromptDesc, { color: theme.textSecondary }]}>{getVendorSuggestionText()}</Text>
            <Pressable
              onPress={() => {
                setShowVendorPrompt(false);
                router.push('/(tabs)/search' as any);
              }}
              style={[s.vendorPromptBtn, { backgroundColor: Colors.primary }]}
            >
              <Feather name="search" size={16} color="#fff" />
              <Text style={s.vendorPromptBtnText}>Browse Vendors</Text>
            </Pressable>
            <Pressable onPress={() => setShowVendorPrompt(false)} style={s.vendorPromptDismiss}>
              <Text style={[s.vendorPromptDismissText, { color: theme.textTertiary }]}>Maybe Later</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorMsg: { fontSize: 16, fontFamily: 'Inter_500Medium' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  content: { padding: 16, gap: 14 },
  heroCard: { borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  dateBadge: { width: 56, height: 64, borderRadius: 14, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  dateMonth: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: '#fff', opacity: 0.9 },
  dateDay: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#fff', marginTop: -2 },
  eventTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', lineHeight: 26 },
  organizer: { fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 4 },
  statusBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10 },
  statusText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  infoCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  infoLabel: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  infoSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  priceCard: { borderRadius: 16, borderWidth: 1, padding: 16, alignItems: 'center', gap: 4 },
  priceTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', letterSpacing: 0.5 },
  priceAmount: { fontSize: 32, fontFamily: 'Inter_700Bold' },
  refundNote: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 4 },
  sectionCard: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 8 },
  desc: { fontSize: 14, fontFamily: 'Inter_400Regular', lineHeight: 22 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  contactText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  ticketCard: { borderRadius: 16, borderWidth: 1, padding: 20, alignItems: 'center', gap: 6 },
  ticketTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  ticketCode: { fontSize: 22, fontFamily: 'Inter_700Bold', letterSpacing: 2, marginTop: 4 },
  ticketHint: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 4 },
  bottomBar: { borderTopWidth: 1, padding: 16 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goingBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14 },
  goingText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 14 },
  actionText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  attendeeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  attendeeAvatars: { flexDirection: 'row', alignItems: 'center' },
  attendeeAvatar: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  attendeeImg: { width: 22, height: 22, borderRadius: 11 },
  attendeeInitial: { fontSize: 10, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  attendeeMore: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  vendorPromptCard: { borderRadius: 20, padding: 28, width: '100%', maxWidth: 360, alignItems: 'center', gap: 10 },
  vendorPromptIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  vendorPromptTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  vendorPromptDesc: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20, marginBottom: 4 },
  vendorPromptBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 14, width: '100%' },
  vendorPromptBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  vendorPromptDismiss: { paddingVertical: 10 },
  vendorPromptDismissText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
});
