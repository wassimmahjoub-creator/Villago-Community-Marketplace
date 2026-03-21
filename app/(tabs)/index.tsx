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
  TextInput,
  KeyboardAvoidingView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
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
import { VendorCardSkeleton, CompactCardSkeleton } from '@/components/Skeleton';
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
}

interface SubscriptionInfo {
  tier: 'basic' | 'pro' | 'premium';
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
}

const HERO_WORDS = ['your culture', 'your language', 'your journey'];
const EVENT_CATEGORIES = ['Networking', 'Cultural', 'Settlement', 'Business', 'Lifestyle', 'Sports', 'Other'];

function CreateEventModal({
  visible,
  onClose,
  onCreated,
  communities,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  communities: Array<{ id: string; name: string }>;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [category, setCategory] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [price, setPrice] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setTitle(''); setDescription(''); setLocation('');
    setDateStr(''); setTimeStr(''); setCategory('');
    setIsFree(true); setPrice(''); setCommunityId(''); setError('');
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Event title is required.'); return; }
    if (!dateStr.trim()) { setError('Date is required (YYYY-MM-DD).'); return; }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateStr.trim())) { setError('Use date format: YYYY-MM-DD'); return; }
    const timeRegex = /^\d{2}:\d{2}$/;
    const time = timeStr.trim() || '09:00';
    if (!timeRegex.test(time)) { setError('Use time format: HH:MM (e.g. 18:30)'); return; }

    const combined = new Date(`${dateStr.trim()}T${time}:00`);
    if (isNaN(combined.getTime())) { setError('Invalid date or time.'); return; }

    setSubmitting(true);
    setError('');
    try {
      const token = await getAuthToken();
      const base = getApiUrl();
      const url = new URL('/api/events', base);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          location: location.trim() || undefined,
          date: combined.toISOString(),
          category: category || undefined,
          price: isFree ? 0 : parseFloat(price) || 0,
          communityId: communityId || undefined,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setError(json.message || 'Failed to create event.');
        setSubmitting(false);
        return;
      }
      reset();
      onCreated();
      onClose();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={[mStyles.container, { backgroundColor: theme.background, paddingBottom: insets.bottom + 20 }]}>
        <View style={[mStyles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={handleClose} style={mStyles.cancelBtn}>
            <Text style={[mStyles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
          </Pressable>
          <Text style={[mStyles.headerTitle, { color: theme.text }]}>New Event</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={[mStyles.postBtn, { backgroundColor: Colors.primary, opacity: submitting ? 0.6 : 1 }]}
          >
            {submitting
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={mStyles.postText}>Post</Text>}
          </Pressable>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={mStyles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!!error && (
              <View style={[mStyles.errorBanner, { backgroundColor: Colors.error + '18' }]}>
                <Feather name="alert-circle" size={14} color={Colors.error} />
                <Text style={[mStyles.errorText, { color: Colors.error }]}>{error}</Text>
              </View>
            )}

            <Text style={[mStyles.label, { color: theme.textSecondary }]}>Event Title *</Text>
            <TextInput
              style={[mStyles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. West African Business Meetup"
              placeholderTextColor={theme.textTertiary}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />

            <View style={mStyles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[mStyles.label, { color: theme.textSecondary }]}>Date *</Text>
                <TextInput
                  style={[mStyles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={theme.textTertiary}
                  value={dateStr}
                  onChangeText={setDateStr}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                />
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={[mStyles.label, { color: theme.textSecondary }]}>Time</Text>
                <TextInput
                  style={[mStyles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
                  placeholder="HH:MM"
                  placeholderTextColor={theme.textTertiary}
                  value={timeStr}
                  onChangeText={setTimeStr}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                />
              </View>
            </View>

            <Text style={[mStyles.label, { color: theme.textSecondary }]}>Location</Text>
            <TextInput
              style={[mStyles.input, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g. Toronto Community Centre, Hall B"
              placeholderTextColor={theme.textTertiary}
              value={location}
              onChangeText={setLocation}
            />

            <Text style={[mStyles.label, { color: theme.textSecondary }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={mStyles.chipsScroll}>
              <View style={mStyles.chips}>
                {EVENT_CATEGORIES.map(cat => (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(prev => prev === cat ? '' : cat)}
                    style={[mStyles.chip, {
                      backgroundColor: category === cat ? Colors.primary : theme.surfaceSecondary,
                      borderColor: category === cat ? Colors.primary : theme.border,
                    }]}
                  >
                    <Text style={[mStyles.chipText, { color: category === cat ? '#fff' : theme.textSecondary }]}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {communities.length > 1 && (
              <>
                <Text style={[mStyles.label, { color: theme.textSecondary }]}>Community</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={mStyles.chipsScroll}>
                  <View style={mStyles.chips}>
                    <Pressable
                      onPress={() => setCommunityId('')}
                      style={[mStyles.chip, {
                        backgroundColor: communityId === '' ? Colors.secondary : theme.surfaceSecondary,
                        borderColor: communityId === '' ? Colors.secondary : theme.border,
                      }]}
                    >
                      <Text style={[mStyles.chipText, { color: communityId === '' ? '#fff' : theme.textSecondary }]}>All</Text>
                    </Pressable>
                    {communities.map(c => (
                      <Pressable
                        key={c.id}
                        onPress={() => setCommunityId(c.id)}
                        style={[mStyles.chip, {
                          backgroundColor: communityId === c.id ? Colors.secondary : theme.surfaceSecondary,
                          borderColor: communityId === c.id ? Colors.secondary : theme.border,
                        }]}
                      >
                        <Text style={[mStyles.chipText, { color: communityId === c.id ? '#fff' : theme.textSecondary }]}>{c.name}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}

            <Text style={[mStyles.label, { color: theme.textSecondary }]}>Admission</Text>
            <View style={mStyles.priceToggle}>
              <Pressable
                onPress={() => setIsFree(true)}
                style={[mStyles.priceBtn, {
                  backgroundColor: isFree ? Colors.success + '18' : theme.surfaceSecondary,
                  borderColor: isFree ? Colors.success : theme.border,
                }]}
              >
                <Feather name="check-circle" size={14} color={isFree ? Colors.success : theme.textTertiary} />
                <Text style={[mStyles.priceBtnText, { color: isFree ? Colors.success : theme.textSecondary }]}>Free</Text>
              </Pressable>
              <View style={{ width: 10 }} />
              <Pressable
                onPress={() => setIsFree(false)}
                style={[mStyles.priceBtn, {
                  backgroundColor: !isFree ? Colors.primary + '15' : theme.surfaceSecondary,
                  borderColor: !isFree ? Colors.primary : theme.border,
                }]}
              >
                <Feather name="dollar-sign" size={14} color={!isFree ? Colors.primary : theme.textTertiary} />
                <Text style={[mStyles.priceBtnText, { color: !isFree ? Colors.primary : theme.textSecondary }]}>Paid</Text>
              </Pressable>
              {!isFree && (
                <TextInput
                  style={[mStyles.priceInput, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
                  placeholder="0.00"
                  placeholderTextColor={theme.textTertiary}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  maxLength={8}
                />
              )}
            </View>

            <Text style={[mStyles.label, { color: theme.textSecondary }]}>Description</Text>
            <TextInput
              style={[mStyles.textarea, { backgroundColor: theme.surfaceSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="Tell people what this event is about..."
              placeholderTextColor={theme.textTertiary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
            <Text style={[mStyles.charCount, { color: theme.textTertiary }]}>{description.length}/500</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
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
            {['Post unlimited events', 'Community-targeted visibility', 'Event promotion tools', 'Analytics on attendance'].map(p => (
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
  const { currentUser } = useApp();
  const [wordIndex, setWordIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [upcomingEvents, setUpcomingEvents] = useState<CommunityEvent[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const wordFade = useRef(new RNAnimated.Value(1)).current;
  const userCommunities = currentUser?.communities || [];

  const hasPaidSub = subscription?.status === 'active' && (subscription.tier === 'pro' || subscription.tier === 'premium');

  const handleRefresh = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRefreshing(true);
    fetchEvents().finally(() => setIsRefreshing(false));
  }, []);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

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
    } catch (e) {
      console.error('Failed to fetch events', e);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      RNAnimated.timing(wordFade, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setWordIndex(prev => (prev + 1) % HERO_WORDS.length);
        RNAnimated.timing(wordFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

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

  const featuredVendors = VENDORS.filter(v => v.isVerified).slice(0, 4);
  const topRated = [...VENDORS].sort((a, b) => b.rating - a.rating).slice(0, 3);

  const handleCategoryPress = (name: string) => {
    router.push({ pathname: '/(tabs)/search', params: { category: name } });
  };

  const handleAddEvent = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasPaidSub) {
      setShowCreate(true);
    } else {
      setShowUpgrade(true);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.logoText}>Lynky</Text>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Your kind of pro.</Text>
        </View>
        <Pressable style={[styles.headerIcon, { backgroundColor: theme.surfaceSecondary }]}>
          <Feather name="bell" size={20} color={theme.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        <Pressable
          style={[styles.searchBar, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/(tabs)/search');
          }}
        >
          <Feather name="search" size={18} color={theme.textTertiary} />
          <Text style={[styles.searchPlaceholder, { color: theme.textTertiary }]}>
            Search services, professionals...
          </Text>
        </Pressable>

        <LinearGradient
          colors={[Colors.primary + '12', Colors.primary + '05', 'transparent']}
          style={styles.heroSection}
        >
          <Text style={[styles.heroTitle, { color: theme.text }]}>
            Find a professional who understands
          </Text>
          <RNAnimated.Text style={[styles.heroHighlight, { opacity: wordFade }]}>
            {HERO_WORDS[wordIndex]}
          </RNAnimated.Text>
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Browse Services</Text>
        </View>
        <CategoryGrid onCategoryPress={handleCategoryPress} />

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Featured Professionals</Text>
          <Pressable onPress={() => router.push('/(tabs)/search')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
            {[1, 2, 3].map(i => <CompactCardSkeleton key={i} />)}
          </ScrollView>
        ) : (
          <FlatList
            data={featuredVendors}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            scrollEnabled={featuredVendors.length > 0}
            renderItem={({ item }) => (
              <VendorCard
                vendor={item}
                variant="compact"
                onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: item.id } })}
              />
            )}
            keyExtractor={item => item.id}
          />
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Events</Text>
          <Pressable onPress={handleAddEvent} style={[styles.addEventBtn, { backgroundColor: Colors.primary + '15', borderColor: Colors.primary + '30' }]}>
            <Feather name="plus" size={14} color={Colors.primary} />
            <Text style={[styles.addEventText, { color: Colors.primary }]}>Host Event</Text>
          </Pressable>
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
              return (
                <Pressable
                  style={[styles.eventCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
                    <View style={[styles.eventPriceBadge, { backgroundColor: isFree ? Colors.success + '15' : Colors.primary + '12' }]}>
                      <Text style={[styles.eventPriceText, { color: isFree ? Colors.success : Colors.primary }]}>
                        {isFree ? 'Free' : `$${item.price}`}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Top Rated in Your Community</Text>
        </View>
        <View style={styles.topRatedList}>
          {isLoading ? (
            <>
              {[1, 2, 3].map(i => <VendorCardSkeleton key={i} />)}
            </>
          ) : (
            topRated.map((vendor, index) => (
              <AnimatedListItem key={vendor.id} index={index}>
                <VendorCard
                  vendor={vendor}
                  onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: vendor.id } })}
                />
              </AnimatedListItem>
            ))
          )}
        </View>
      </ScrollView>

      <Pressable
        style={({ pressed }) => [
          styles.fab,
          pressed && { transform: [{ scale: 0.95 }] },
        ]}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push('/chat');
        }}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          style={styles.fabGradient}
        >
          <MaterialCommunityIcons name="creation" size={26} color="#FFFFFF" />
        </LinearGradient>
      </Pressable>

      <CreateEventModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => { fetchEvents(); }}
        communities={userCommunities}
      />
      <UpgradeModal visible={showUpgrade} onClose={() => setShowUpgrade(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  logoText: { fontSize: 30, fontFamily: 'Inter_700Bold', color: '#F08C6A', letterSpacing: -0.5 },
  headerTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.1 },
  headerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchPlaceholder: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  heroSection: { paddingHorizontal: 20, paddingVertical: 28, marginBottom: 4 },
  heroTitle: { fontSize: 24, fontFamily: 'Inter_600SemiBold', lineHeight: 32 },
  heroHighlight: { fontSize: 26, fontFamily: 'Inter_700Bold', color: Colors.primary, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
    marginTop: 8,
  },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  seeAll: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.primary },
  addEventBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  addEventText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  horizontalList: { paddingHorizontal: 20, paddingBottom: 8 },
  topRatedList: { paddingHorizontal: 20 },
  eventCard: {
    width: 220,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginRight: 10,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  eventDate: { width: 44, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  eventMonth: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  eventDay: { fontSize: 22, fontFamily: 'Inter_700Bold', marginTop: -2 },
  eventInfo: { flex: 1, gap: 4 },
  eventTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', lineHeight: 18 },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  eventMetaText: { fontSize: 11, fontFamily: 'Inter_400Regular', flexShrink: 1 },
  eventPriceBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 2 },
  eventPriceText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  emptyEvents: {
    marginHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 28,
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  emptyEventsTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', marginTop: 4 },
  emptyEventsBody: { fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 20 },
  fab: { position: 'absolute', bottom: 100, right: 20, zIndex: 10 },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
});

const mStyles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  cancelBtn: { padding: 4, minWidth: 60 },
  cancelText: { fontSize: 15, fontFamily: 'Inter_400Regular' },
  headerTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  postBtn: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, minWidth: 60, alignItems: 'center' },
  postText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: { fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1 },
  label: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 6, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  row: { flexDirection: 'row' },
  textarea: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    minHeight: 100,
  },
  charCount: { fontSize: 11, fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  chipsScroll: { marginBottom: 0 },
  chips: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  priceToggle: { flexDirection: 'row', alignItems: 'center' },
  priceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  priceBtnText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  priceInput: {
    flex: 1,
    marginLeft: 10,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
});

const uStyles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#ccc', marginBottom: 20 },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 22, fontFamily: 'Inter_700Bold', textAlign: 'center', marginBottom: 10 },
  body: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  perks: { width: '100%', gap: 10, marginBottom: 24 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  perkText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  upgradeBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  notNow: { fontSize: 14, fontFamily: 'Inter_400Regular' },
});
