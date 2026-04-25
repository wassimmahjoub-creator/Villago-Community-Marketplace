import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const BLUE = '#1877F2';
const BG = '#F0F2F5';
const CARD = '#FFFFFF';

interface CommunityEvent {
  id: number;
  title: string;
  date: string;
  location: string | null;
  price: number | null;
  maxCapacity: number | null;
  ticketsSold: number | null;
}

interface CommunityQuestion {
  id: number;
  title: string;
  body: string;
  category: string | null;
  authorName: string;
  authorAvatar?: string | null;
  upvoteCount: number;
  replyCount: number;
  createdAt: string;
  communityName?: string | null;
}

interface VendorSpotlight {
  userId: string;
  businessName: string | null;
  services: string[] | null;
  photoUrl: string | null;
  rating: number | null;
  reviewCount: number | null;
  userName: string;
  userAvatar: string | null;
  communities: Array<{ id: string; name: string }>;
  subscriptionTier: string | null;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, currentUser } = useApp();
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [questions, setQuestions] = useState<CommunityQuestion[]>([]);
  const [vendors, setVendors] = useState<VendorSpotlight[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchData = useCallback(async () => {
    const base = getApiUrl();
    const token = await getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    await Promise.allSettled([
      (async () => {
        try {
          const res = await fetch(new URL('/api/events', base).toString(), { headers });
          if (res.ok) {
            const j = await res.json();
            if (j?.events) setEvents(j.events.slice(0, 6));
          }
        } catch {}
      })(),
      (async () => {
        try {
          const url = token
            ? new URL('/api/community/questions/personalized', base)
            : new URL('/api/community/questions?sort=recent', base);
          const res = await fetch(url.toString(), { headers });
          if (res.ok) {
            const j = await res.json();
            if (Array.isArray(j)) setQuestions(j.slice(0, 5));
          }
        } catch {}
      })(),
      (async () => {
        try {
          const res = await fetch(new URL('/api/vendors?sort=highest_rated&limit=4', base).toString(), { headers });
          if (res.ok) {
            const j = await res.json();
            if (j?.vendors) setVendors(j.vendors.slice(0, 4));
          }
        } catch {}
      })(),
      (async () => {
        if (!token) return;
        try {
          const res = await fetch(new URL('/api/messages/unread-count', base).toString(), { headers });
          if (res.ok) { const j = await res.json(); setUnreadCount(j.count || 0); }
        } catch {}
      })(),
    ]);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRefresh = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRefreshing(true);
    fetchData().finally(() => setIsRefreshing(false));
  }, [fetchData]);

  const avatarUrl = currentUser?.avatarUrl;
  const userName = currentUser?.name || 'You';

  const renderEventCard = ({ item }: { item: CommunityEvent }) => {
    const date = new Date(item.date);
    const month = date.toLocaleDateString('en-CA', { month: 'short' }).toUpperCase();
    const day = date.getDate();
    const isFree = !item.price || item.price === 0;
    const spotsLeft = item.maxCapacity ? item.maxCapacity - (item.ticketsSold || 0) : null;
    const COVER_IMGS = [
      'https://images.unsplash.com/photo-1489392191049-fc10c97e64b9?w=400&q=80',
      'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400&q=80',
      'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400&q=80',
    ];
    const img = COVER_IMGS[item.id % COVER_IMGS.length];
    return (
      <Pressable style={s.eventCard} onPress={() => router.push(`/events/${item.id}`)}>
        <View style={s.eventImgWrap}>
          <Image source={{ uri: img }} style={s.eventImg} contentFit="cover" />
          <View style={[s.eventPriceBadge, { backgroundColor: isFree ? '#22C55E' : BLUE }]}>
            <Text style={s.eventPriceText}>{isFree ? 'FREE' : `$${item.price}`}</Text>
          </View>
        </View>
        <View style={s.eventInfo}>
          <View style={[s.eventDateBadge, { backgroundColor: BLUE + '12' }]}>
            <Text style={[s.eventDateMonth, { color: BLUE }]}>{month}</Text>
            <Text style={[s.eventDateDay, { color: BLUE }]}>{day}</Text>
          </View>
          <Text style={s.eventTitle} numberOfLines={2}>{item.title}</Text>
          {item.location && (
            <View style={s.eventLocRow}>
              <Feather name="map-pin" size={10} color="#9CA3AF" />
              <Text style={s.eventLoc} numberOfLines={1}>{item.location}</Text>
            </View>
          )}
          {spotsLeft !== null && spotsLeft <= 10 && (
            <Text style={s.eventSpots}>{spotsLeft} spots left</Text>
          )}
        </View>
      </Pressable>
    );
  };

  const renderQuestion = (q: CommunityQuestion) => (
    <Pressable key={q.id} style={s.pulseCard} onPress={() => router.push(`/community/${q.id}`)}>
      <View style={s.pulseHeader}>
        <View style={[s.pulseAvatar, { backgroundColor: BLUE }]}>
          <Text style={s.pulseAvatarText}>{(q.authorName || 'A')[0].toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.pulseName}>{q.authorName}</Text>
          {q.communityName && <Text style={s.pulseCommunity}>{q.communityName} · {timeAgo(q.createdAt)}</Text>}
        </View>
        <Text style={s.pulseTime}>{timeAgo(q.createdAt)}</Text>
      </View>
      <Text style={s.pulseQuestion} numberOfLines={2}>{q.title}</Text>
      <View style={s.pulseFooter}>
        <Text style={s.pulseAnswers}>{q.replyCount} {q.replyCount === 1 ? 'answer' : 'answers'}</Text>
        <View style={[s.answerBtn, { backgroundColor: BLUE + '12' }]}>
          <Text style={[s.answerBtnText, { color: BLUE }]}>Answer</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={[s.container, { backgroundColor: BG }]}>
      {/* ── STICKY HEADER ── */}
      <View style={[s.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Text style={s.logo}>VillaGo</Text>
        <Pressable style={s.searchBar} onPress={() => router.push('/(tabs)/search')}>
          <Feather name="search" size={15} color="#9CA3AF" />
          <Text style={s.searchPlaceholder}>Search communities, vendors…</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable style={s.iconBtn} onPress={() => router.push('/(tabs)/messages')}>
            <Ionicons name="notifications-outline" size={20} color="#374151" />
            {unreadCount > 0 && (
              <View style={s.notifBadge}>
                <Text style={s.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={s.headerAvatar} contentFit="cover" />
            ) : (
              <View style={[s.headerAvatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 }}>{(userName[0] || 'V').toUpperCase()}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={BLUE} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 90 }}
      >
        {/* ── POST COMPOSER ── */}
        <View style={[s.card, { marginTop: 8 }]}>
          <View style={s.composerRow}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={s.composerAvatar} contentFit="cover" />
            ) : (
              <View style={[s.composerAvatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 16 }}>{(userName[0] || 'V').toUpperCase()}</Text>
              </View>
            )}
            <Pressable
              style={s.composerInput}
              onPress={() => isAuthenticated ? router.push('/community') : router.push('/auth/login')}
            >
              <Text style={s.composerPlaceholder}>Share with your community…</Text>
            </Pressable>
          </View>
          <View style={s.composerActions}>
            <Pressable style={s.composerAction} onPress={() => router.push('/events/create')}>
              <Ionicons name="calendar-outline" size={18} color={BLUE} />
              <Text style={s.composerActionLabel}>Event</Text>
            </Pressable>
            <Pressable style={s.composerAction} onPress={() => router.push('/(tabs)/search')}>
              <Feather name="briefcase" size={17} color="#F7B928" />
              <Text style={s.composerActionLabel}>Service</Text>
            </Pressable>
            <Pressable style={s.composerAction} onPress={() => router.push('/(tabs)/community')}>
              <Ionicons name="help-circle-outline" size={18} color="#E91E8C" />
              <Text style={s.composerActionLabel}>Question</Text>
            </Pressable>
          </View>
        </View>

        {/* ── EVENTS CAROUSEL ── */}
        <View style={[s.card, { marginTop: 8, paddingHorizontal: 0 }]}>
          <View style={[s.sectionHeader, { paddingHorizontal: 16 }]}>
            <Text style={s.sectionTitle}>Events in your communities</Text>
            <Pressable onPress={() => router.push('/events/mine')}>
              <Text style={[s.seeAll, { color: BLUE }]}>See all</Text>
            </Pressable>
          </View>
          {events.length > 0 ? (
            <FlatList
              data={events}
              renderItem={renderEventCard}
              keyExtractor={e => e.id.toString()}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 4 }}
              scrollEnabled={events.length > 1}
            />
          ) : (
            <View style={s.emptySection}>
              <Feather name="calendar" size={28} color="#D1D5DB" />
              <Text style={s.emptyText}>No upcoming events yet</Text>
              <Pressable onPress={() => router.push('/events/create')}>
                <Text style={[s.emptyAction, { color: BLUE }]}>Host the first one →</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ── VENDOR SPOTLIGHT ── */}
        {vendors.length > 0 && (
          <View style={[s.card, { marginTop: 8 }]}>
            <View style={s.sectionHeader}>
              <View>
                <Text style={s.sectionTitle}>Trusted in your community</Text>
                <Text style={s.sectionSub}>Verified by community members</Text>
              </View>
              <Pressable onPress={() => router.push('/(tabs)/search')}>
                <Text style={[s.seeAll, { color: BLUE }]}>Explore</Text>
              </Pressable>
            </View>
            {vendors.map((v) => {
              const displayName = v.businessName || v.userName;
              const role = v.services?.[0] || 'Professional';
              const rating = v.rating ? v.rating.toFixed(1) : null;
              return (
                <Pressable
                  key={v.userId}
                  style={s.vendorRow}
                  onPress={() => router.push(`/vendor/${v.userId}`)}
                >
                  <View style={s.vendorAvatarWrap}>
                    {v.photoUrl ? (
                      <Image source={{ uri: v.photoUrl }} style={s.vendorAvatar} contentFit="cover" />
                    ) : (
                      <View style={[s.vendorAvatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 18 }}>{(displayName[0] || 'V').toUpperCase()}</Text>
                      </View>
                    )}
                    <View style={s.verifiedBadge}>
                      <Feather name="check" size={8} color="#fff" />
                    </View>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.vendorName} numberOfLines={1}>{displayName}</Text>
                    <Text style={s.vendorRole} numberOfLines={1}>{role}</Text>
                    {rating && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
                        <Text style={s.vendorStar}>★ {rating}</Text>
                        {v.reviewCount ? <Text style={s.vendorReviews}>({v.reviewCount} reviews)</Text> : null}
                      </View>
                    )}
                  </View>
                  <Pressable
                    style={[s.connectBtn, { backgroundColor: BLUE + '14' }]}
                    onPress={() => router.push(`/vendor/${v.userId}`)}
                  >
                    <Text style={[s.connectBtnText, { color: BLUE }]}>View</Text>
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* ── COMMUNITY PULSE ── */}
        <View style={[s.card, { marginTop: 8, marginBottom: 4 }]}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Community Pulse</Text>
            <Pressable onPress={() => router.push('/(tabs)/community')}>
              <Text style={[s.seeAll, { color: BLUE }]}>Ask</Text>
            </Pressable>
          </View>
          {questions.length > 0 ? (
            questions.map(renderQuestion)
          ) : (
            <View style={s.emptySection}>
              <Feather name="message-circle" size={28} color="#D1D5DB" />
              <Text style={s.emptyText}>No questions yet in your communities</Text>
              <Pressable onPress={() => router.push('/(tabs)/community')}>
                <Text style={[s.emptyAction, { color: BLUE }]}>Ask the first question →</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ── BECOME A VENDOR CTA ── */}
        {!isAuthenticated && (
          <Pressable style={s.ctaBanner} onPress={() => router.push('/auth/register')}>
            <View style={{ flex: 1 }}>
              <Text style={s.ctaTitle}>Offer services to your community</Text>
              <Text style={s.ctaSub}>Join as a vendor and grow your business</Text>
            </View>
            <View style={[s.ctaBtn, { backgroundColor: '#fff' }]}>
              <Text style={[s.ctaBtnText, { color: BLUE }]}>Get started →</Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    backgroundColor: CARD,
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  logo: { fontFamily: 'Inter_700Bold', fontSize: 22, color: BLUE, letterSpacing: -0.5 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0F2F5',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchPlaceholder: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#9CA3AF', flex: 1 },
  iconBtn: { position: 'relative', width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0F2F5', alignItems: 'center', justifyContent: 'center' },
  notifBadge: {
    position: 'absolute', top: -2, right: -2, width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#E41E3F', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff',
  },
  notifBadgeText: { color: '#fff', fontSize: 9, fontFamily: 'Inter_700Bold' },
  headerAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: BLUE },
  card: {
    backgroundColor: CARD,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  composerAvatar: { width: 42, height: 42, borderRadius: 21, flexShrink: 0 },
  composerInput: {
    flex: 1, backgroundColor: '#F0F2F5', borderRadius: 24,
    paddingHorizontal: 16, paddingVertical: 11,
  },
  composerPlaceholder: { fontFamily: 'Inter_400Regular', fontSize: 14, color: '#9CA3AF' },
  composerActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F3F4F6', paddingTop: 10, gap: 4 },
  composerAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 6, borderRadius: 8 },
  composerActionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#65676B' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#111827' },
  sectionSub: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  seeAll: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  eventCard: {
    width: 180,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    backgroundColor: CARD,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  eventImgWrap: { position: 'relative' },
  eventImg: { width: '100%', height: 100 },
  eventPriceBadge: {
    position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 20,
  },
  eventPriceText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 10 },
  eventInfo: { padding: 10 },
  eventDateBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-start', marginBottom: 6 },
  eventDateMonth: { fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  eventDateDay: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  eventTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#111827', lineHeight: 16, marginBottom: 4 },
  eventLocRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  eventLoc: { fontFamily: 'Inter_400Regular', fontSize: 10, color: '#9CA3AF', flex: 1 },
  eventSpots: { fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#EF4444', marginTop: 3 },
  emptySection: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#9CA3AF' },
  emptyAction: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  vendorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F9FAFB' },
  vendorAvatarWrap: { position: 'relative', flexShrink: 0 },
  vendorAvatar: { width: 48, height: 48, borderRadius: 24 },
  verifiedBadge: {
    position: 'absolute', bottom: -1, right: -1, width: 18, height: 18, borderRadius: 9,
    backgroundColor: BLUE, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  vendorName: { fontFamily: 'Inter_700Bold', fontSize: 14, color: '#111827' },
  vendorRole: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#6B7280' },
  vendorStar: { fontFamily: 'Inter_600SemiBold', fontSize: 11, color: '#F59E0B' },
  vendorReviews: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF' },
  connectBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  connectBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  pulseCard: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F9FAFB' },
  pulseHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  pulseAvatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  pulseAvatarText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 14 },
  pulseName: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#111827' },
  pulseCommunity: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF' },
  pulseTime: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF' },
  pulseQuestion: { fontFamily: 'Inter_500Medium', fontSize: 14, color: '#1F2937', lineHeight: 20, marginBottom: 8 },
  pulseFooter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pulseAnswers: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#6B7280' },
  answerBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  answerBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  ctaBanner: {
    margin: 16,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#111827',
  },
  ctaTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#fff', marginBottom: 3 },
  ctaSub: { fontFamily: 'Inter_400Regular', fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  ctaBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  ctaBtnText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
});
