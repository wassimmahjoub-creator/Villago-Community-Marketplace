import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
  Animated as RNAnimated,
  Modal,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { VENDORS } from '@/lib/data';
import { CategoryGrid } from '@/components/CategoryGrid';
import { VendorCard } from '@/components/VendorCard';
import { VendorCardSkeleton } from '@/components/Skeleton';
import { AnimatedListItem } from '@/components/AnimatedList';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

interface CommunityEvent {
  id: number;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  organizerName: string | null;
  price: number | null;
  category: string | null;
  communityId: string | null;
  maxCapacity: number | null;
  ticketsSold: number | null;
}

interface SubscriptionInfo {
  tier: 'basic' | 'pro' | 'premium';
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
}

interface CommunityQuestion {
  id: number;
  title: string;
  body: string;
  category: string | null;
  authorName: string;
  upvoteCount: number;
  replyCount: number;
  createdAt: string;
}

const HEADER_WORDS = ['your community', 'your culture', 'your language'];

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

function UpgradeModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" transparent onRequestClose={onClose}>
      <View style={uStyles.overlay}>
        <Pressable style={uStyles.backdrop} onPress={onClose} />
        <View style={[uStyles.sheet, { backgroundColor: theme.surface, paddingBottom: insets.bottom + 24 }]}>
          <View style={uStyles.handle} />
          <LinearGradient colors={[Colors.primary + '20', Colors.accent + '10']} style={uStyles.iconWrap}>
            <MaterialCommunityIcons name="calendar-star" size={40} color={Colors.primary} />
          </LinearGradient>
          <Text style={[uStyles.title, { color: theme.text }]}>Post Community Events</Text>
          <Text style={[uStyles.body, { color: theme.textSecondary }]}>
            Upgrade to a Pro or Premium subscription to host and promote events within your diaspora community.
          </Text>
          <View style={uStyles.perks}>
            {['Post unlimited events', 'Community-targeted visibility', 'Ticket sales with 92% payout', 'Attendee tracking & check-in'].map(p => (
              <View key={p} style={uStyles.perkRow}>
                <Feather name="check-circle" size={16} color={Colors.success} />
                <Text style={[uStyles.perkText, { color: theme.text }]}>{p}</Text>
              </View>
            ))}
          </View>
          <Pressable
            style={[uStyles.upgradeBtn, { backgroundColor: Colors.primary }]}
            onPress={() => { onClose(); router.push('/vendor/dashboard'); }}
          >
            <Text style={uStyles.upgradeBtnText}>Upgrade Subscription</Text>
          </Pressable>
          <Pressable onPress={onClose} style={{ marginTop: 12 }}>
            <Text style={[uStyles.notNow, { color: theme.textTertiary }]}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser, isAuthenticated } = useApp();
  const [headerWordIndex, setHeaderWordIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [upcomingEvents, setUpcomingEvents] = useState<CommunityEvent[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<CommunityQuestion[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const headerWordFade = useRef(new RNAnimated.Value(1)).current;

  const hasPaidSub = subscription?.status === 'active' && (subscription.tier === 'pro' || subscription.tier === 'premium');

  const fetchEvents = useCallback(async () => {
    try {
      const base = getApiUrl();
      const url = new URL('/api/events', base);
      const token = await getAuthToken();
      const res = await fetch(url.toString(), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.events) setUpcomingEvents(json.events);
      }
    } catch {}
  }, []);

  const fetchQuestions = useCallback(async () => {
    try {
      const base = getApiUrl();
      const url = new URL('/api/community/questions?sort=recent', base);
      const res = await fetch(url.toString());
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) setRecentQuestions(json.slice(0, 3));
      }
    } catch {}
  }, []);

  const handleRefresh = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRefreshing(true);
    Promise.all([fetchEvents(), fetchQuestions()]).finally(() => setIsRefreshing(false));
  }, [fetchEvents, fetchQuestions]);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.timing(headerWordFade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setHeaderWordIndex(prev => (prev + 1) % HEADER_WORDS.length);
        RNAnimated.timing(headerWordFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { fetchEvents(); fetchQuestions(); }, [fetchEvents, fetchQuestions]);

  useEffect(() => {
    const fetchSub = async () => {
      try {
        const token = await getAuthToken();
        if (!token) return;
        const base = getApiUrl();
        const url = new URL('/api/subscription', base);
        const res = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const json = await res.json();
          if (json?.subscription) setSubscription(json.subscription);
        }
      } catch {}
    };
    fetchSub();
  }, []);

  const topProfessionals = [...VENDORS].sort((a, b) => b.rating - a.rating).slice(0, 5);

  const handleCategoryPress = (name: string) => {
    router.push({ pathname: '/(tabs)/search', params: { category: name } });
  };

  const handleAddEvent = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasPaidSub) {
      router.push('/events/create');
    } else {
      setShowUpgrade(true);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.logoText}>Villago</Text>
          <RNAnimated.Text style={[styles.headerTitle, { color: theme.textSecondary, opacity: headerWordFade }]}>{HEADER_WORDS[headerWordIndex]}</RNAnimated.Text>
        </View>
        <Pressable style={[styles.headerIcon, { backgroundColor: theme.surfaceSecondary }]}>
          <Feather name="bell" size={20} color={theme.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />
        }
      >
        <View style={[styles.sectionHeader, { marginTop: 16 }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Events</Text>
          <View style={styles.eventActions}>
            {isAuthenticated && (
              <Pressable onPress={() => router.push('/events/tickets')} style={styles.myEventsLink}>
                <Text style={[styles.seeAll, { marginRight: 8 }]}>My Tickets</Text>
              </Pressable>
            )}
            {hasPaidSub && (
              <Pressable onPress={() => router.push('/events/mine')} style={styles.myEventsLink}>
                <Text style={[styles.seeAll, { marginRight: 8 }]}>My Events</Text>
              </Pressable>
            )}
            <Pressable onPress={handleAddEvent} style={[styles.addEventBtn, { backgroundColor: Colors.primary + '15', borderColor: Colors.primary + '30' }]}>
              <Feather name="plus" size={14} color={Colors.primary} />
              <Text style={[styles.addEventText, { color: Colors.primary }]}>Host</Text>
            </Pressable>
          </View>
        </View>

        {upcomingEvents.length === 0 ? (
          <Pressable
            onPress={handleAddEvent}
            style={[styles.emptyEvents, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
          >
            <MaterialCommunityIcons name="calendar-plus" size={32} color={Colors.primary + '80'} />
            <Text style={[styles.emptyEventsTitle, { color: theme.text }]}>No upcoming events yet</Text>
            <Text style={[styles.emptyEventsBody, { color: theme.textSecondary }]}>
              {hasPaidSub ? 'Be the first to host an event for your community.' : 'Upgrade to Pro to host community events.'}
            </Text>
          </Pressable>
        ) : (
          <FlatList
            data={upcomingEvents}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            keyExtractor={item => item.id.toString()}
            renderItem={({ item }) => {
              const date = new Date(item.date);
              const month = date.toLocaleDateString('en-CA', { month: 'short' }).toUpperCase();
              const day = date.getDate();
              const isFree = !item.price || item.price === 0;
              const spotsInfo = item.maxCapacity ? `${item.maxCapacity - (item.ticketsSold || 0)} left` : null;
              return (
                <Pressable
                  style={[styles.eventCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/events/[id]', params: { id: item.id } });
                  }}
                >
                  <View style={[styles.eventDate, { backgroundColor: Colors.primary + '12' }]}>
                    <Text style={[styles.eventMonth, { color: Colors.primary }]}>{month}</Text>
                    <Text style={[styles.eventDay, { color: Colors.primary }]}>{day}</Text>
                  </View>
                  <View style={styles.eventInfo}>
                    <Text style={[styles.eventTitle, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
                    {item.location && (
                      <View style={styles.eventMeta}>
                        <Feather name="map-pin" size={11} color={theme.textTertiary} />
                        <Text style={[styles.eventMetaText, { color: theme.textSecondary }]} numberOfLines={1}>{item.location}</Text>
                      </View>
                    )}
                    <View style={styles.eventBottom}>
                      <View style={[styles.eventPriceBadge, { backgroundColor: isFree ? Colors.success + '15' : Colors.primary + '12' }]}>
                        <Text style={[styles.eventPriceText, { color: isFree ? Colors.success : Colors.primary }]}>
                          {isFree ? 'Free' : `$${item.price}`}
                        </Text>
                      </View>
                      {spotsInfo && (
                        <Text style={[styles.spotsText, { color: theme.textTertiary }]}>{spotsInfo}</Text>
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Browse Services</Text>
        </View>
        <CategoryGrid onCategoryPress={handleCategoryPress} />

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Top Professionals</Text>
          <Pressable onPress={() => router.push('/(tabs)/search')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        <View style={styles.topRatedList}>
          {isLoading ? (
            <>{[1, 2, 3].map(i => <VendorCardSkeleton key={i} />)}</>
          ) : (
            topProfessionals.map((vendor, index) => (
              <AnimatedListItem key={vendor.id} index={index}>
                <VendorCard vendor={vendor} onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: vendor.id } })} />
              </AnimatedListItem>
            ))
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Activity</Text>
          <Pressable onPress={() => router.push('/(tabs)/community')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        {recentQuestions.length === 0 ? (
          <Pressable
            onPress={() => router.push('/(tabs)/community')}
            style={[styles.emptyActivity, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
          >
            <Feather name="message-circle" size={28} color={Colors.secondary + '80'} />
            <Text style={[styles.emptyEventsTitle, { color: theme.text }]}>Join the conversation</Text>
            <Text style={[styles.emptyEventsBody, { color: theme.textSecondary }]}>
              Ask questions, share advice, and connect with your community.
            </Text>
          </Pressable>
        ) : (
          <View style={styles.activityList}>
            {recentQuestions.map((q) => {
              const timeAgo = getTimeAgo(q.createdAt);
              return (
                <Pressable
                  key={q.id}
                  style={[styles.activityCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/community/[id]', params: { id: q.id } });
                  }}
                >
                  <View style={styles.activityTop}>
                    <View style={[styles.activityAvatar, { backgroundColor: Colors.secondary + '18' }]}>
                      <Text style={styles.activityAvatarText}>{q.authorName?.charAt(0)?.toUpperCase() || '?'}</Text>
                    </View>
                    <View style={styles.activityMeta}>
                      <Text style={[styles.activityAuthor, { color: theme.text }]}>{q.authorName}</Text>
                      <Text style={[styles.activityTime, { color: theme.textTertiary }]}>{timeAgo}</Text>
                    </View>
                    {q.category && (
                      <View style={[styles.activityCatBadge, { backgroundColor: Colors.accent + '12' }]}>
                        <Text style={[styles.activityCatText, { color: Colors.accent }]}>{q.category}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.activityTitle, { color: theme.text }]} numberOfLines={2}>{q.title}</Text>
                  <View style={styles.activityStats}>
                    <View style={styles.activityStat}>
                      <Feather name="arrow-up" size={13} color={theme.textTertiary} />
                      <Text style={[styles.activityStatText, { color: theme.textSecondary }]}>{q.upvoteCount || 0}</Text>
                    </View>
                    <View style={styles.activityStat}>
                      <Feather name="message-circle" size={13} color={theme.textTertiary} />
                      <Text style={[styles.activityStatText, { color: theme.textSecondary }]}>{q.replyCount || 0} replies</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomSearchWrap, { bottom: Platform.OS === 'web' ? 84 : 80 }]}>
        <Pressable
          style={[styles.searchBar, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)', borderColor: theme.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)' }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/chat');
          }}
        >
          <Feather name="search" size={18} color={theme.textTertiary} />
          <Text style={[styles.searchPlaceholder, { color: theme.textTertiary }]}>Search</Text>
        </Pressable>
      </View>

      <UpgradeModal visible={showUpgrade} onClose={() => setShowUpgrade(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  headerLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  logoText: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#F08C6A', letterSpacing: -0.5 },
  headerTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.1 },
  headerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  bottomSearchWrap: { position: 'absolute', left: 0, right: 0, zIndex: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 48, borderRadius: 24, borderWidth: 1, gap: 10 },
  searchPlaceholder: { fontSize: 16, fontFamily: 'Inter_400Regular' },
  emptyActivity: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed' as const, padding: 28, alignItems: 'center' as const, gap: 8, marginBottom: 8 },
  activityList: { paddingHorizontal: 20, gap: 10, marginBottom: 8 },
  activityCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  activityTop: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  activityAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const },
  activityAvatarText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.secondary },
  activityMeta: { flex: 1 },
  activityAuthor: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  activityTime: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  activityCatBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  activityCatText: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  activityTitle: { fontSize: 14, fontFamily: 'Inter_500Medium', lineHeight: 20 },
  activityStats: { flexDirection: 'row' as const, gap: 16 },
  activityStat: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 },
  activityStatText: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14, marginTop: 8 },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  seeAll: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.primary },
  eventActions: { flexDirection: 'row', alignItems: 'center' },
  myEventsLink: { marginRight: 4 },
  addEventBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  addEventText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  horizontalList: { paddingHorizontal: 20, paddingBottom: 8 },
  topRatedList: { paddingHorizontal: 20 },
  eventCard: { width: 220, borderRadius: 14, borderWidth: 1, padding: 14, marginRight: 10, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  eventDate: { width: 44, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  eventMonth: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  eventDay: { fontSize: 22, fontFamily: 'Inter_700Bold', marginTop: -2 },
  eventInfo: { flex: 1, gap: 4 },
  eventTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', lineHeight: 18 },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventMetaText: { fontSize: 11, fontFamily: 'Inter_400Regular', flexShrink: 1 },
  eventBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  eventPriceBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  eventPriceText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  spotsText: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  emptyEvents: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', padding: 28, alignItems: 'center', gap: 8, marginBottom: 8 },
  emptyEventsTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginTop: 4 },
  emptyEventsBody: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
});

const uStyles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, alignItems: 'center' },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#ccc', marginBottom: 20 },
  iconWrap: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 10 },
  body: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  perks: { width: '100%', gap: 10, marginBottom: 24 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  perkText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  upgradeBtn: { width: '100%', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  upgradeBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  notNow: { fontSize: 14, fontFamily: 'Inter_400Regular' },
});
