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
  Image,
  ActivityIndicator,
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
  feedReason?: string | null;
}

interface VendorAnnouncement {
  id: number;
  vendorId: string;
  title: string;
  body: string;
  type: string;
  businessName: string | null;
  photoUrl: string | null;
  imageUrl: string | null;
  ctaType: string | null;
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
  const { isAuthenticated, currentUser } = useApp();
  const [headerWordIndex, setHeaderWordIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [upcomingEvents, setUpcomingEvents] = useState<CommunityEvent[]>([]);
  const [recentQuestions, setRecentQuestions] = useState<CommunityQuestion[]>([]);
  const [announcements, setAnnouncements] = useState<VendorAnnouncement[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [feedMode, setFeedMode] = useState<'foryou' | 'recent'>('foryou');
  const [unreadCount, setUnreadCount] = useState(0);
  const [aiInsights, setAiInsights] = useState<Array<{ type: string; title: string; reason: string; icon: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);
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
      const token = await getAuthToken();
      if (feedMode === 'foryou' && token) {
        const url = new URL('/api/community/questions/personalized', base);
        const res = await globalThis.fetch(url.toString(), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json)) setRecentQuestions(json.slice(0, 5));
        }
      } else {
        const url = new URL('/api/community/questions?sort=recent', base);
        const res = await globalThis.fetch(url.toString());
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json)) setRecentQuestions(json.slice(0, 5));
        }
      }
    } catch {}
  }, [feedMode]);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const base = getApiUrl();
      const url = new URL('/api/vendor/announcements', base);
      const res = await fetch(url.toString());
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) setAnnouncements(json.slice(0, 5));
      }
    } catch {}
  }, []);

  const fetchAiInsights = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      setAiLoading(true);
      const base = getApiUrl();
      const res = await globalThis.fetch(new URL('/api/ai/feed-insights', base).toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.insights && Array.isArray(json.insights)) setAiInsights(json.insights);
      }
    } catch {} finally {
      setAiLoading(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRefreshing(true);
    Promise.all([fetchEvents(), fetchQuestions(), fetchAnnouncements(), fetchAiInsights()]).finally(() => setIsRefreshing(false));
  }, [fetchEvents, fetchQuestions, fetchAnnouncements, fetchAiInsights]);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.timing(headerWordFade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setHeaderWordIndex(prev => (prev + 1) % HEADER_WORDS.length);
        RNAnimated.timing(headerWordFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { fetchEvents(); fetchQuestions(); fetchAnnouncements(); fetchAiInsights(); }, [fetchEvents, fetchQuestions, fetchAnnouncements, fetchAiInsights]);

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

  const userId = currentUser ? currentUser.id : null;

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchUnread = async () => {
      try {
        const token = await getAuthToken();
        if (!token) return;
        const base = getApiUrl();
        const dmRes = await globalThis.fetch(new URL('/api/dm/conversations', base).toString(), {
          headers: { Authorization: `Bearer ${token}` },
        });
        let total = 0;
        if (dmRes.ok) {
          const data = await dmRes.json();
          total += (data.conversations || []).reduce((sum: number, c: any) => sum + (c.unreadCount || 0), 0);
        }
        setUnreadCount(total);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, userId]);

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
          <Text style={styles.logoText}>VillaGo</Text>
          <RNAnimated.Text style={[styles.headerTitle, { color: theme.textSecondary, opacity: headerWordFade }]}>{HEADER_WORDS[headerWordIndex]}</RNAnimated.Text>
        </View>
        <Pressable
          style={[styles.headerIcon, { backgroundColor: unreadCount > 0 ? Colors.primary + '15' : theme.surfaceSecondary }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/(tabs)/messages');
          }}
        >
          <Feather name="bell" size={20} color={unreadCount > 0 ? Colors.primary : theme.textSecondary} />
          {unreadCount > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <View style={[styles.topSearchWrap, { backgroundColor: theme.background }]}>
        <Pressable
          style={[styles.searchBar, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)', borderColor: theme.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)' }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/chat');
          }}
        >
          <Feather name="message-circle" size={18} color={theme.textTertiary} />
          <Text style={[styles.searchPlaceholder, { color: theme.textTertiary }]}>Ask VillaGo AI anything...</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />
        }
      >
        {isAuthenticated && (aiInsights.length > 0 || aiLoading) && (
          <View style={{ marginTop: 16, marginBottom: 8 }}>
            <View style={[styles.sectionHeader, { marginTop: 0, marginBottom: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Feather name="zap" size={16} color={Colors.primary} />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>AI Picks for You</Text>
              </View>
              <Pressable onPress={fetchAiInsights} hitSlop={8}>
                <Feather name="refresh-cw" size={14} color={theme.textTertiary} />
              </Pressable>
            </View>
            {aiLoading ? (
              <View style={{ paddingHorizontal: 20, flexDirection: 'row', gap: 10 }}>
                {[1, 2].map(i => (
                  <View key={i} style={{ flex: 1, backgroundColor: theme.surfaceSecondary, borderRadius: 14, padding: 16, height: 88 }}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                  </View>
                ))}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
                {aiInsights.map((item, i) => {
                  const iconMap: Record<string, string> = { star: 'star', calendar: 'calendar', users: 'users', zap: 'zap', heart: 'heart', 'trending-up': 'trending-up', compass: 'compass', award: 'award' };
                  const iconName = iconMap[item.icon] || 'zap';
                  return (
                    <Pressable
                      key={`ai-${i}`}
                      style={[aiPickStyles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        if (item.type === 'vendor') router.push('/(tabs)/search');
                        else if (item.type === 'event') router.push('/(tabs)/search');
                        else if (item.type === 'question') router.push('/(tabs)/community');
                        else router.push('/chat');
                      }}
                    >
                      <View style={[aiPickStyles.iconCircle, { backgroundColor: Colors.primary + '12' }]}>
                        <Feather name={iconName as any} size={16} color={Colors.primary} />
                      </View>
                      <Text style={[aiPickStyles.cardTitle, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
                      <Text style={[aiPickStyles.cardReason, { color: theme.textSecondary }]} numberOfLines={2}>{item.reason}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>
        )}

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

        {announcements.length > 0 && (
          <View style={styles.sponsoredSection}>
            {announcements.map((item) => (
              <Pressable
                key={item.id}
                style={[styles.sponsoredCard, { borderColor: theme.border }]}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push({ pathname: '/vendor/[id]', params: { id: item.vendorId } });
                }}
              >
                <LinearGradient
                  colors={[Colors.primary + '08', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sponsoredGradient}
                />
                <View style={styles.sponsoredAccent} />
                <View style={styles.sponsoredContent}>
                  <View style={styles.sponsoredHeader}>
                    <View style={[styles.sponsoredAvatar, { backgroundColor: Colors.primary + '15' }]}>
                      <Text style={styles.sponsoredAvatarText}>{item.businessName?.charAt(0)?.toUpperCase() || 'V'}</Text>
                    </View>
                    <View style={styles.sponsoredMeta}>
                      <View style={styles.sponsoredNameRow}>
                        <Text style={[styles.sponsoredBizName, { color: theme.text }]} numberOfLines={1}>{item.businessName || 'Business'}</Text>
                        <View style={[styles.sponsoredPill, { backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' }]}>
                          <Text style={[styles.sponsoredPillText, { color: theme.textTertiary }]}>Sponsored</Text>
                        </View>
                      </View>
                      <View style={styles.sponsoredTypeRow}>
                        <View style={[styles.sponsoredTypeBadge, { backgroundColor: item.type === 'offer' ? Colors.success + '12' : item.type === 'promotion' ? Colors.accent + '12' : Colors.primary + '12' }]}>
                          <Feather name={item.type === 'offer' ? 'tag' : item.type === 'promotion' ? 'trending-up' : 'info'} size={10} color={item.type === 'offer' ? Colors.success : item.type === 'promotion' ? Colors.accent : Colors.primary} />
                          <Text style={[styles.sponsoredTypeText, { color: item.type === 'offer' ? Colors.success : item.type === 'promotion' ? Colors.accent : Colors.primary }]}>
                            {item.type === 'offer' ? 'Special Offer' : item.type === 'promotion' ? 'Promotion' : 'Business Update'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.sponsoredTitle, { color: theme.text }]} numberOfLines={2}>{item.title}</Text>
                  <Text style={[styles.sponsoredBody, { color: theme.textSecondary }]} numberOfLines={2}>{item.body}</Text>
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.announcementImage} />
                  ) : null}
                  <View style={styles.sponsoredAction}>
                    <Text style={styles.sponsoredActionText}>
                      {item.ctaType === 'book_now' ? 'Book Now' : item.ctaType === 'learn_more' ? 'Learn More' : item.ctaType === 'contact' ? 'Contact' : 'View Business'}
                    </Text>
                    <Feather name="arrow-right" size={12} color={Colors.primary} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {announcements.length === 0 && (
          <Pressable
            style={[styles.promoEmptyCard, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
            onPress={() => router.push('/vendor/dashboard')}
          >
            <View style={[styles.promoEmptyIcon, { backgroundColor: Colors.primary + '12' }]}>
              <Feather name="briefcase" size={22} color={Colors.primary} />
            </View>
            <View style={styles.promoEmptyContent}>
              <Text style={[styles.promoEmptyTitle, { color: theme.text }]}>Promote your business</Text>
              <Text style={[styles.promoEmptySub, { color: theme.textSecondary }]}>Reach thousands in your community with a promoted listing</Text>
            </View>
            <Feather name="chevron-right" size={18} color={Colors.primary} />
          </Pressable>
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
        <FlatList
          data={topProfessionals}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          scrollEnabled={topProfessionals.length > 0}
          renderItem={({ item }) => (
            <VendorCard vendor={item} variant="compact" onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: item.id } })} />
          )}
          keyExtractor={item => item.id}
        />

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Pulse</Text>
          <Pressable onPress={() => router.push('/(tabs)/community')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        {isAuthenticated && (
          <View style={styles.feedToggleRow}>
            <Pressable
              style={[styles.feedToggle, feedMode === 'foryou' && styles.feedToggleActive]}
              onPress={() => setFeedMode('foryou')}
            >
              <Feather name="star" size={13} color={feedMode === 'foryou' ? '#FFF' : theme.textSecondary} />
              <Text style={[styles.feedToggleText, { color: feedMode === 'foryou' ? '#FFF' : theme.textSecondary }]}>For You</Text>
            </Pressable>
            <Pressable
              style={[styles.feedToggle, feedMode === 'recent' && styles.feedToggleActive]}
              onPress={() => setFeedMode('recent')}
            >
              <Feather name="clock" size={13} color={feedMode === 'recent' ? '#FFF' : theme.textSecondary} />
              <Text style={[styles.feedToggleText, { color: feedMode === 'recent' ? '#FFF' : theme.textSecondary }]}>Recent</Text>
            </Pressable>
          </View>
        )}
        {recentQuestions.length === 0 && announcements.length === 0 ? (
          <Pressable
            onPress={() => router.push('/(tabs)/community')}
            style={[styles.emptyActivity, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
          >
            <Feather name="message-circle" size={28} color={Colors.primary + '80'} />
            <Text style={[styles.emptyEventsTitle, { color: theme.text }]}>Join the conversation</Text>
            <Text style={[styles.emptyEventsBody, { color: theme.textSecondary }]}>
              Ask questions, share advice, and connect with your community.
            </Text>
          </Pressable>
        ) : (
          <View style={styles.activityList}>
            {announcements.slice(0, 2).map((a) => {
              const timeAgo = getTimeAgo(a.createdAt);
              return (
                <Pressable
                  key={`anno-${a.id}`}
                  style={[styles.activityCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/vendor/[id]', params: { id: a.vendorId } });
                  }}
                >
                  <View style={styles.activityTop}>
                    <View style={[styles.activityAvatar, { backgroundColor: Colors.primary + '15' }]}>
                      <Text style={styles.activityAvatarText}>{a.businessName?.charAt(0)?.toUpperCase() || 'V'}</Text>
                    </View>
                    <View style={styles.activityMeta}>
                      <Text style={[styles.activityAuthor, { color: theme.text }]}>{a.businessName || 'Vendor'}</Text>
                      <Text style={[styles.activityTime, { color: theme.textTertiary }]}>{timeAgo}</Text>
                    </View>
                    <View style={[styles.activityCatBadge, { backgroundColor: Colors.primary + '12' }]}>
                      <Text style={[styles.activityCatText, { color: Colors.primary }]}>
                        {a.type === 'offer' ? 'Offer' : a.type === 'promotion' ? 'Promo' : 'Update'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.activityTitle, { color: theme.text }]} numberOfLines={2}>{a.title}</Text>
                  <Text style={[styles.activityAnnoBody, { color: theme.textSecondary }]} numberOfLines={2}>{a.body}</Text>
                </Pressable>
              );
            })}
            {recentQuestions.map((q) => {
              const timeAgo = getTimeAgo(q.createdAt);
              return (
                <Pressable
                  key={`q-${q.id}`}
                  style={[styles.activityCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/community/[id]', params: { id: q.id } });
                  }}
                >
                  <View style={styles.activityTop}>
                    <View style={[styles.activityAvatar, { backgroundColor: Colors.primary + '18' }]}>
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
                  {feedMode === 'foryou' && q.feedReason && (
                    <View style={[styles.feedReasonTag, { backgroundColor: Colors.primary + '10' }]}>
                      <Feather
                        name={q.feedReason === 'From your community' ? 'users' : q.feedReason === 'Based on your interests' ? 'heart' : q.feedReason === 'Trending' ? 'trending-up' : 'help-circle'}
                        size={11}
                        color={Colors.primary}
                      />
                      <Text style={[styles.feedReasonText, { color: Colors.primary }]}>{q.feedReason}</Text>
                    </View>
                  )}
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
  headerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const, position: 'relative' as const },
  bellBadge: {
    position: 'absolute' as const,
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  scroll: { flex: 1 },
  topSearchWrap: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 48, borderRadius: 24, borderWidth: 1, gap: 10 },
  searchPlaceholder: { fontSize: 16, fontFamily: 'Inter_400Regular' },
  sponsoredSection: { paddingHorizontal: 16, marginTop: 12, gap: 10 },
  sponsoredCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
  sponsoredGradient: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  sponsoredAccent: {
    position: 'absolute' as const,
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  sponsoredContent: { paddingLeft: 16, paddingRight: 14, paddingVertical: 14, gap: 8 },
  sponsoredHeader: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  sponsoredAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center' as const, justifyContent: 'center' as const },
  sponsoredAvatarText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.primary },
  sponsoredMeta: { flex: 1, gap: 3 },
  sponsoredNameRow: { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
  sponsoredBizName: { fontSize: 14, fontFamily: 'Inter_600SemiBold', flex: 1, marginRight: 8 },
  sponsoredPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  sponsoredPillText: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  sponsoredTypeRow: { flexDirection: 'row' as const },
  sponsoredTypeBadge: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  sponsoredTypeText: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  sponsoredTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', lineHeight: 20 },
  sponsoredBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  announcementImage: { width: '100%' as any, height: 140, borderRadius: 10, marginTop: 8, marginBottom: 4 },
  sponsoredAction: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, marginTop: 2 },
  sponsoredActionText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  promoEmptyCard: {
    marginHorizontal: 16,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
  },
  promoEmptyIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center' as const, justifyContent: 'center' as const },
  promoEmptyContent: { flex: 1 },
  promoEmptyTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
  promoEmptySub: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  activityAnnoBody: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18, marginTop: 4 },
  feedToggleRow: { flexDirection: 'row' as const, marginHorizontal: 20, gap: 8, marginBottom: 10 },
  feedToggle: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: 'transparent' },
  feedToggleActive: { backgroundColor: Colors.primary },
  feedToggleText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  feedReasonTag: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-start' as const, marginTop: 2 },
  feedReasonText: { fontSize: 11, fontFamily: 'Inter_500Medium' },
  emptyActivity: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed' as const, padding: 28, alignItems: 'center' as const, gap: 8, marginBottom: 8 },
  activityList: { paddingHorizontal: 20, gap: 10, marginBottom: 8 },
  activityCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  activityTop: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10 },
  activityAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const },
  activityAvatarText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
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

const aiPickStyles = StyleSheet.create({
  card: { width: 160, borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  iconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 2 },
  cardTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', lineHeight: 18 },
  cardReason: { fontSize: 11, fontFamily: 'Inter_400Regular', lineHeight: 16 },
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
