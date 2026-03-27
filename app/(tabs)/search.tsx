import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  Modal,
  useWindowDimensions,
  ActivityIndicator,
  RefreshControl,
  Animated as RNAnimated,
  PanResponder,
} from 'react-native';
import { Image } from 'expo-image';
import { Audio } from 'expo-av';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { VendorSearchCard } from '@/components/VendorCard';
import { AnimatedListItem } from '@/components/AnimatedList';
import { CategoryGrid } from '@/components/CategoryGrid';
import { SERVICE_CATEGORIES } from '@/lib/data';
import Colors from '@/constants/colors';
import { apiRequest, getApiUrl, getAuthToken } from '@/lib/query-client';

const COUNTRIES = [
  'Afghanistan','Albania','Algeria','Angola','Argentina','Armenia','Australia','Austria','Azerbaijan',
  'Bahrain','Bangladesh','Belarus','Belgium','Benin','Bolivia','Bosnia & Herzegovina','Brazil','Bulgaria','Burkina Faso','Burundi',
  'Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo (DRC)','Congo (Republic)','Costa Rica','Croatia','Cuba','Cyprus','Czech Republic',
  'Denmark','Djibouti','Dominican Republic',
  'Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia',
  'Finland','France',
  'Gabon','Gambia','Georgia','Germany','Ghana','Greece','Guatemala','Guinea','Guinea-Bissau','Guyana',
  'Haiti','Honduras','Hungary',
  'India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Ivory Coast',
  'Jamaica','Japan','Jordan',
  'Kazakhstan','Kenya','Kosovo','Kuwait','Kyrgyzstan',
  'Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Lithuania',
  'Madagascar','Malawi','Malaysia','Mali','Mauritania','Mauritius','Mexico','Moldova','Mongolia','Montenegro','Morocco','Mozambique','Myanmar',
  'Namibia','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway',
  'Oman',
  'Pakistan','Palestine','Panama','Paraguay','Peru','Philippines','Poland','Portugal',
  'Qatar',
  'Romania','Russia','Rwanda',
  'Saudi Arabia','Senegal','Serbia','Sierra Leone','Singapore','Slovakia','Slovenia','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Sweden','Switzerland','Syria',
  'Taiwan','Tajikistan','Tanzania','Thailand','Togo','Trinidad & Tobago','Tunisia','Turkey','Turkmenistan',
  'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
  'Venezuela','Vietnam',
  'Yemen',
  'Zambia','Zimbabwe',
];

const SERVICE_TYPES = [
  'Legal', 'Healthcare', 'Finance', 'Real Estate', 'Education',
  'Trades & Services', 'Beauty & Wellness', 'Food & Catering',
  'Transportation', 'Tech & Consulting', 'Immigration Services', 'Childcare & Family',
];

const SORT_OPTIONS = [
  { key: 'best_match', label: 'Best Match' },
  { key: 'highest_rated', label: 'Highest Rated' },
  { key: 'closest', label: 'Closest' },
  { key: 'most_reviewed', label: 'Most Reviewed' },
];

interface SearchVendor {
  userId: string;
  businessName: string | null;
  services: string[] | null;
  languages: string[] | null;
  dialects: string[] | null;
  locationAddress: string | null;
  locationLat: number | null;
  locationLng: number | null;
  phone: string | null;
  whatsapp: string | null;
  photoUrl: string | null;
  videoUrl: string | null;
  subscriptionTier: string | null;
  newcomerFriendly: boolean | null;
  isVerified: boolean | null;
  rating: number | null;
  reviewCount: number | null;
  userName: string;
  userAvatar: string | null;
  distance: number;
  communities: Array<{ id: string; name: string; color: string }>;
  confirmations: Array<{ communityId: string; communityName: string; count: number }>;
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { q: initialQuery, category: initialCategory } = useLocalSearchParams<{ q?: string; category?: string }>();
  const inputRef = useRef<TextInput>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedRef = useRef(false);

  const [query, setQuery] = useState(initialQuery || initialCategory || '');
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery || initialCategory || '');
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('best_match');
  const [hasVideo, setHasVideo] = useState(false);
  const [newcomerFriendly, setNewcomerFriendly] = useState(false);
  const [nearMe, setNearMe] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [showCountryModal, setShowCountryModal] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const webMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const pulseAnim = useRef(new RNAnimated.Value(1)).current;

  const [viewMode, setViewMode] = useState<'list' | 'swipe'>('list');
  const [swipeIndex, setSwipeIndex] = useState(0);
  const swipeX = useRef(new RNAnimated.Value(0)).current;
  const swipeY = useRef(new RNAnimated.Value(0)).current;

  const swipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 10,
      onPanResponderMove: (_e, g) => {
        swipeX.setValue(g.dx);
        swipeY.setValue(g.dy * 0.15);
      },
      onPanResponderRelease: (_e, g) => {
        if (Math.abs(g.dx) > 100) {
          const dir = g.dx > 0 ? 1 : -1;
          RNAnimated.timing(swipeX, { toValue: dir * 400, duration: 200, useNativeDriver: true }).start(() => {
            swipeX.setValue(0);
            swipeY.setValue(0);
            setSwipeIndex(prev => prev + 1);
          });
        } else {
          RNAnimated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start();
          RNAnimated.spring(swipeY, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const numColumns = Platform.OS === 'web' && width >= 900 ? 3 : Platform.OS === 'web' && width >= 600 ? 2 : 1;

  const isSearchActive = !!(debouncedQuery || selectedCountries.length > 0 || selectedService || hasVideo || newcomerFriendly || nearMe);

  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(text);
    }, 300);
  }, []);

  const startSearchPulse = () => {
    RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        RNAnimated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopSearchPulse = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  const handleMicPress = useCallback(async () => {
    if (isRecording) {
      await stopVoiceRecording();
      return;
    }
    if (isTranscribing) return;

    if (Platform.OS === 'web') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        webChunksRef.current = [];
        const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) webChunksRef.current.push(e.data);
        };
        mediaRecorder.start();
        webMediaRecorderRef.current = mediaRecorder;
        setIsRecording(true);
        startSearchPulse();
      } catch {
        return;
      }
      return;
    }

    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') return;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setIsRecording(true);
      startSearchPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (err) {
      console.error('Mic permission error:', err);
    }
  }, [isRecording, isTranscribing]);

  const stopVoiceRecording = useCallback(async () => {
    stopSearchPulse();
    setIsRecording(false);
    setIsTranscribing(true);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const baseUrl = getApiUrl();
      const token = await getAuthToken();
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const recorder = webMediaRecorderRef.current;
        if (!recorder) { setIsTranscribing(false); return; }
        const blob = await new Promise<Blob>((resolve) => {
          recorder.onstop = () => {
            resolve(new Blob(webChunksRef.current, { type: 'audio/webm' }));
          };
          recorder.stop();
          recorder.stream.getTracks().forEach(t => t.stop());
        });
        webMediaRecorderRef.current = null;
        formData.append('audio', blob, 'recording.webm');
      } else {
        if (!recordingRef.current) { setIsTranscribing(false); return; }
        await recordingRef.current.stopAndUnloadAsync();
        const uri = recordingRef.current.getURI();
        recordingRef.current = null;
        if (!uri) { setIsTranscribing(false); return; }
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
        const { File: ExpoFile } = await import('expo-file-system');
        const file = new ExpoFile(uri);
        formData.append('audio', file as any);
      }

      const uploadFetch = Platform.OS === 'web' ? globalThis.fetch : (await import('expo/fetch')).fetch;
      const res = await uploadFetch(`${baseUrl}api/ai/transcribe`, {
        method: 'POST',
        headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
        body: formData,
      });

      if (!res.ok) throw new Error(`Transcription failed: ${res.status}`);
      const data = await res.json();
      if (data.text && data.text.trim()) {
        const transcribed = data.text.trim();
        setQuery(transcribed);
        setDebouncedQuery(transcribed);
      }
    } catch (err) {
      console.error('Voice search error:', err);
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  const filteredCountries = useMemo(() => {
    if (!countrySearch.trim()) return COUNTRIES;
    return COUNTRIES.filter(c => c.toLowerCase().includes(countrySearch.toLowerCase()));
  }, [countrySearch]);

  const buildSearchUrl = useCallback((pageParam: number) => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (selectedCountries.length > 0) params.set('countries', selectedCountries.join(','));
    if (selectedService) params.set('service', selectedService);
    if (sortBy) params.set('sort', sortBy);
    if (hasVideo) params.set('hasVideo', 'true');
    if (newcomerFriendly) params.set('newcomerFriendly', 'true');
    if (nearMe && userLocation) {
      params.set('lat', String(userLocation.lat));
      params.set('lng', String(userLocation.lng));
    }
    params.set('page', String(pageParam));
    params.set('limit', '20');
    return `/api/search?${params.toString()}`;
  }, [debouncedQuery, selectedCountries, selectedService, sortBy, hasVideo, newcomerFriendly, nearMe, userLocation]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useInfiniteQuery<{ vendors: SearchVendor[]; total: number; page: number; hasMore: boolean }>({
    queryKey: ['/api/search', debouncedQuery, selectedCountries, selectedService, sortBy, hasVideo, newcomerFriendly, nearMe, userLocation],
    queryFn: async ({ pageParam }) => {
      const url = buildSearchUrl(pageParam as number);
      const res = await apiRequest('GET', url);
      return res.json();
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: isSearchActive,
  });

  const { data: featuredData, isLoading: featuredLoading } = useQuery<{ vendors: SearchVendor[] }>({
    queryKey: ['/api/search', 'featured-top-rated'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/search?sort=highest_rated&limit=8');
      return res.json();
    },
    enabled: !isSearchActive,
  });

  const { data: recentData, isLoading: recentLoading } = useQuery<{ vendors: SearchVendor[] }>({
    queryKey: ['/api/search', 'recent-vendors'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/search?sort=most_reviewed&limit=6');
      return res.json();
    },
    enabled: !isSearchActive,
  });

  const vendors = useMemo(() => {
    return data?.pages.flatMap(p => p.vendors) || [];
  }, [data]);

  const featuredVendors = featuredData?.vendors || [];
  const recentVendors = recentData?.vendors || [];

  const totalResults = data?.pages[0]?.total || 0;

  const handleNearMe = useCallback(async () => {
    if (nearMe) {
      setNearMe(false);
      setUserLocation(null);
      return;
    }

    if (Platform.OS === 'web') {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setNearMe(true);
          },
          () => setNearMe(false),
        );
      }
    } else {
      try {
        const Location = await import('expo-location');
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({});
          setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
          setNearMe(true);
        }
      } catch {
        setNearMe(false);
      }
    }
    if (Platform.OS !== 'web') Haptics.selectionAsync();
  }, [nearMe]);

  const toggleCountry = (country: string) => {
    setSelectedCountries(prev =>
      prev.includes(country) ? prev.filter(c => c !== country) : [...prev, country]
    );
  };

  const handleCategoryPress = (name: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setQuery(name);
    setDebouncedQuery(name);
  };

  const clearSearch = () => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedCountries([]);
    setSelectedService(null);
    setSortBy('best_match');
    setHasVideo(false);
    setNewcomerFriendly(false);
    setNearMe(false);
    setUserLocation(null);
  };

  const getEmptyMessage = () => {
    const parts: string[] = [];
    if (debouncedQuery) parts.push(`"${debouncedQuery}"`);
    if (selectedCountries.length > 0) {
      parts.push(selectedCountries.join(', '));
    }
    if (selectedService) parts.push(selectedService.toLowerCase());

    const searchDesc = parts.length > 0 ? parts.join(' ') : 'your search';

    return `No results found for ${searchDesc}. Try expanding your search or searching more broadly.`;
  };

  const renderVendor = useCallback(({ item, index }: { item: SearchVendor; index: number }) => (
    <View style={numColumns > 1 ? { flex: 1 / numColumns, padding: 6 } : undefined}>
      <AnimatedListItem index={index % 20}>
        <VendorSearchCard
          vendor={item}
          onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: item.userId } })}
          showDistance={nearMe && item.distance > 0}
        />
      </AnimatedListItem>
    </View>
  ), [numColumns, nearMe]);

  const renderFeaturedCard = (vendor: SearchVendor) => {
    const rating = vendor.rating || 0;
    const reviewCount = vendor.reviewCount || 0;
    return (
      <Pressable
        key={vendor.userId}
        style={[styles.featuredCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: vendor.userId } })}
      >
        {vendor.photoUrl || vendor.userAvatar ? (
          <Image
            source={{ uri: vendor.photoUrl || vendor.userAvatar || '' }}
            style={styles.featuredCardImage}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.featuredCardImagePlaceholder, { backgroundColor: Colors.primary + '12' }]}>
            <Feather name="user" size={28} color={Colors.primary} />
          </View>
        )}
        <View style={styles.featuredCardBody}>
          <View style={styles.featuredNameRow}>
            <Text style={[styles.featuredCardName, { color: theme.text }]} numberOfLines={1}>
              {vendor.businessName || vendor.userName}
            </Text>
            {vendor.isVerified && (
              <Feather name="check-circle" size={13} color={Colors.primary} />
            )}
          </View>
          {vendor.services && vendor.services.length > 0 && (
            <Text style={[styles.featuredCardServices, { color: theme.textSecondary }]} numberOfLines={1}>
              {vendor.services.slice(0, 2).join(' · ')}
            </Text>
          )}
          {rating > 0 && (
            <View style={styles.featuredCardRating}>
              <Feather name="star" size={12} color="#F59E0B" />
              <Text style={[styles.featuredCardRatingText, { color: theme.text }]}>{rating.toFixed(1)}</Text>
              <Text style={[styles.featuredCardReviewCount, { color: theme.textTertiary }]}>({reviewCount})</Text>
            </View>
          )}
          {vendor.locationAddress && (
            <View style={styles.featuredCardLocation}>
              <Feather name="map-pin" size={11} color={theme.textTertiary} />
              <Text style={[styles.featuredCardLocationText, { color: theme.textTertiary }]} numberOfLines={1}>
                {vendor.locationAddress}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  const renderDiscoveryView = () => (
    <ScrollView
      style={styles.discoveryContainer}
      contentContainerStyle={[styles.discoveryContent, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.discoverySectionHeader}>
        <Text style={[styles.discoverySectionTitle, { color: theme.text }]}>Browse by Category</Text>
      </View>
      <CategoryGrid onCategoryPress={handleCategoryPress} />

      <View style={styles.discoverySectionHeader}>
        <Text style={[styles.discoverySectionTitle, { color: theme.text }]}>Featured Professionals</Text>
        <Pressable onPress={() => { setSortBy('highest_rated'); setQuery(' '); setDebouncedQuery(' '); }}>
          <Text style={styles.seeAllText}>See all</Text>
        </Pressable>
      </View>
      {featuredLoading ? (
        <View style={styles.featuredLoading}>
          <ActivityIndicator size="small" color={Colors.primary} />
        </View>
      ) : featuredVendors.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.featuredScroll}
        >
          {featuredVendors.map(renderFeaturedCard)}
        </ScrollView>
      ) : (
        <View style={styles.featuredEmpty}>
          <Text style={[styles.featuredEmptyText, { color: theme.textTertiary }]}>No professionals available yet</Text>
        </View>
      )}

      {recentVendors.length > 0 && (
        <>
          <View style={styles.discoverySectionHeader}>
            <Text style={[styles.discoverySectionTitle, { color: theme.text }]}>Most Reviewed</Text>
          </View>
          <View style={styles.recentVendorsList}>
            {recentVendors.map((vendor) => (
              <Pressable
                key={vendor.userId}
                style={[styles.recentVendorRow, { borderBottomColor: theme.border }]}
                onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: vendor.userId } })}
              >
                {vendor.photoUrl || vendor.userAvatar ? (
                  <Image
                    source={{ uri: vendor.photoUrl || vendor.userAvatar || '' }}
                    style={styles.recentVendorAvatar}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.recentVendorAvatarPlaceholder, { backgroundColor: Colors.primary + '12' }]}>
                    <Feather name="user" size={18} color={Colors.primary} />
                  </View>
                )}
                <View style={styles.recentVendorInfo}>
                  <View style={styles.recentVendorNameRow}>
                    <Text style={[styles.recentVendorName, { color: theme.text }]} numberOfLines={1}>
                      {vendor.businessName || vendor.userName}
                    </Text>
                    {vendor.isVerified && (
                      <Feather name="check-circle" size={12} color={Colors.primary} />
                    )}
                  </View>
                  {vendor.services && vendor.services.length > 0 && (
                    <Text style={[styles.recentVendorServices, { color: theme.textSecondary }]} numberOfLines={1}>
                      {vendor.services.slice(0, 3).join(' · ')}
                    </Text>
                  )}
                </View>
                {(vendor.rating || 0) > 0 && (
                  <View style={styles.recentVendorRating}>
                    <Feather name="star" size={12} color="#F59E0B" />
                    <Text style={[styles.recentVendorRatingText, { color: theme.text }]}>{(vendor.rating || 0).toFixed(1)}</Text>
                  </View>
                )}
                <Feather name="chevron-right" size={16} color={theme.textTertiary} />
              </Pressable>
            ))}
          </View>
        </>
      )}

      <View style={[styles.discoveryPromo, { backgroundColor: Colors.primary + '08', borderColor: Colors.primary + '20' }]}>
        <View style={[styles.discoveryPromoIcon, { backgroundColor: Colors.primary + '15' }]}>
          <Feather name="mic" size={20} color={Colors.primary} />
        </View>
        <View style={styles.discoveryPromoContent}>
          <Text style={[styles.discoveryPromoTitle, { color: theme.text }]}>Try voice search</Text>
          <Text style={[styles.discoveryPromoSub, { color: theme.textSecondary }]}>Tap the mic icon to search in any language</Text>
        </View>
      </View>
    </ScrollView>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerTitleRow}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Explore</Text>
          {isSearchActive && (
            <Pressable onPress={clearSearch} style={styles.clearAllBtn}>
              <Text style={styles.clearAllText}>Clear all</Text>
            </Pressable>
          )}
        </View>
        <View style={[styles.searchBar, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }, isRecording && { borderColor: Colors.error }]}>
          <Feather name="search" size={18} color={theme.textTertiary} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={isTranscribing ? "Transcribing..." : isRecording ? "Listening..." : "Search services, professionals..."}
            placeholderTextColor={isRecording ? Colors.error : theme.textTertiary}
            value={query}
            onChangeText={handleQueryChange}
            autoCapitalize="none"
            editable={!isRecording && !isTranscribing}
            testID="search-input"
          />
          {query.length > 0 && !isRecording && !isTranscribing && (
            <Pressable onPress={() => { setQuery(''); setDebouncedQuery(''); }}>
              <Feather name="x" size={18} color={theme.textTertiary} />
            </Pressable>
          )}
          {isTranscribing ? (
            <ActivityIndicator size="small" color={Colors.primary} />
          ) : (
            <Pressable onPress={handleMicPress} style={styles.micBtn} testID="voice-search-btn">
              {isRecording ? (
                <RNAnimated.View style={{ transform: [{ scale: pulseAnim }] }}>
                  <Feather name="mic-off" size={18} color={Colors.error} />
                </RNAnimated.View>
              ) : (
                <Feather name="mic" size={18} color={Colors.primary} />
              )}
            </Pressable>
          )}
        </View>
      </View>

      {isSearchActive ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filtersScroll}
            contentContainerStyle={styles.filtersContent}
          >
            <Pressable
              style={[
                styles.filterChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
                selectedCountries.length > 0 && styles.filterChipActive,
              ]}
              onPress={() => setShowCountryModal(true)}
              testID="country-filter"
            >
              <Feather name="globe" size={14} color={selectedCountries.length > 0 ? '#FFF' : theme.text} />
              <Text style={[
                styles.filterChipText,
                { color: theme.text },
                selectedCountries.length > 0 && styles.filterChipTextActive,
              ]}>
                {selectedCountries.length > 0 ? `Country (${selectedCountries.length})` : 'Country of origin'}
              </Text>
              <Feather name="chevron-down" size={14} color={selectedCountries.length > 0 ? '#FFF' : theme.textTertiary} />
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
                !!selectedService && styles.filterChipActive,
              ]}
              onPress={() => setShowServiceModal(true)}
              testID="service-filter"
            >
              <Feather name="briefcase" size={14} color={selectedService ? '#FFF' : theme.text} />
              <Text style={[
                styles.filterChipText,
                { color: theme.text },
                !!selectedService && styles.filterChipTextActive,
              ]}>
                {selectedService || 'Service'}
              </Text>
              <Feather name="chevron-down" size={14} color={selectedService ? '#FFF' : theme.textTertiary} />
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
                nearMe && styles.filterChipActive,
              ]}
              onPress={handleNearMe}
              testID="near-me-filter"
            >
              <Feather name="map-pin" size={14} color={nearMe ? '#FFF' : theme.text} />
              <Text style={[
                styles.filterChipText,
                { color: theme.text },
                nearMe && styles.filterChipTextActive,
              ]}>Near me</Text>
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
                hasVideo && styles.filterChipActive,
              ]}
              onPress={() => {
                setHasVideo(v => !v);
                if (Platform.OS !== 'web') Haptics.selectionAsync();
              }}
            >
              <Feather name="video" size={14} color={hasVideo ? '#FFF' : theme.text} />
              <Text style={[
                styles.filterChipText,
                { color: theme.text },
                hasVideo && styles.filterChipTextActive,
              ]}>Has video</Text>
            </Pressable>

            <Pressable
              style={[
                styles.filterChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
                newcomerFriendly && styles.filterChipActive,
              ]}
              onPress={() => {
                setNewcomerFriendly(v => !v);
                if (Platform.OS !== 'web') Haptics.selectionAsync();
              }}
            >
              <Feather name="compass" size={14} color={newcomerFriendly ? '#FFF' : theme.text} />
              <Text style={[
                styles.filterChipText,
                { color: theme.text },
                newcomerFriendly && styles.filterChipTextActive,
              ]}>Newcomer-friendly</Text>
            </Pressable>
          </ScrollView>

          <View style={[styles.resultsHeader, { borderBottomColor: theme.border }]}>
            <Text style={[styles.resultsCount, { color: theme.textSecondary }]}>
              {isLoading ? 'Searching...' : `${totalResults} result${totalResults !== 1 ? 's' : ''}`}
            </Text>
            <View style={styles.resultsActions}>
              <Pressable
                style={[styles.viewToggleBtn, viewMode === 'list' && { backgroundColor: Colors.primary + '18' }]}
                onPress={() => { setViewMode('list'); setSwipeIndex(0); }}
              >
                <Feather name="list" size={16} color={viewMode === 'list' ? Colors.primary : theme.textSecondary} />
              </Pressable>
              <Pressable
                style={[styles.viewToggleBtn, viewMode === 'swipe' && { backgroundColor: Colors.primary + '18' }]}
                onPress={() => { setViewMode('swipe'); setSwipeIndex(0); }}
              >
                <Feather name="layers" size={16} color={viewMode === 'swipe' ? Colors.primary : theme.textSecondary} />
              </Pressable>
              <Pressable style={styles.sortButton} onPress={() => setShowSortModal(true)}>
                <Feather name="sliders" size={16} color={theme.textSecondary} />
                <Text style={[styles.sortText, { color: theme.textSecondary }]}>
                  {SORT_OPTIONS.find(s => s.key === sortBy)?.label || 'Sort'}
                </Text>
              </Pressable>
            </View>
          </View>

          {isLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : vendors.length > 0 && viewMode === 'swipe' ? (
            (() => {
              const currentVendor = vendors[swipeIndex % vendors.length];
              const rotate = swipeX.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-18deg', '0deg', '18deg'] });
              const likeOpacity = swipeX.interpolate({ inputRange: [0, 80], outputRange: [0, 1], extrapolate: 'clamp' });
              const passOpacity = swipeX.interpolate({ inputRange: [-80, 0], outputRange: [1, 0], extrapolate: 'clamp' });
              return (
                <View style={styles.swipeContainer}>
                  <Text style={[styles.swipeHint, { color: theme.textTertiary }]}>
                    {swipeIndex + 1} / {vendors.length} — Swipe to discover
                  </Text>
                  <RNAnimated.View
                    style={[styles.swipeCard, { backgroundColor: theme.surface, borderColor: theme.border, transform: [{ translateX: swipeX }, { translateY: swipeY }, { rotate }] }]}
                    {...swipePanResponder.panHandlers}
                  >
                    <RNAnimated.View style={[styles.swipeLabel, styles.swipeLabelLike, { opacity: likeOpacity }]}>
                      <Text style={styles.swipeLabelText}>SAVE</Text>
                    </RNAnimated.View>
                    <RNAnimated.View style={[styles.swipeLabel, styles.swipeLabelPass, { opacity: passOpacity }]}>
                      <Text style={styles.swipeLabelText}>SKIP</Text>
                    </RNAnimated.View>
                    {currentVendor.photoUrl ? (
                      <Image source={{ uri: currentVendor.photoUrl }} style={styles.swipeCardImage} contentFit="cover" />
                    ) : (
                      <View style={[styles.swipeCardImagePlaceholder, { backgroundColor: Colors.primary + '15' }]}>
                        <Feather name="user" size={48} color={Colors.primary} />
                      </View>
                    )}
                    <View style={styles.swipeCardBody}>
                      <View style={styles.swipeCardNameRow}>
                        <Text style={[styles.swipeCardName, { color: theme.text }]} numberOfLines={1}>
                          {currentVendor.businessName || currentVendor.userName}
                        </Text>
                        {currentVendor.isVerified && (
                          <View style={[styles.verifiedBadge, { backgroundColor: Colors.primary + '18' }]}>
                            <Feather name="check-circle" size={12} color={Colors.primary} />
                            <Text style={[styles.verifiedText, { color: Colors.primary }]}>Verified</Text>
                          </View>
                        )}
                      </View>
                      {currentVendor.services && currentVendor.services.length > 0 && (
                        <Text style={[styles.swipeCardServices, { color: theme.textSecondary }]} numberOfLines={1}>
                          {currentVendor.services.slice(0, 3).join(' · ')}
                        </Text>
                      )}
                      {currentVendor.languages && currentVendor.languages.length > 0 && (
                        <View style={styles.swipeCardLangs}>
                          <Feather name="globe" size={12} color={Colors.primary} />
                          <Text style={[styles.swipeCardLangText, { color: theme.textSecondary }]}>
                            {currentVendor.languages.join(', ')}
                            {currentVendor.dialects && currentVendor.dialects.length > 0 ? ` (${currentVendor.dialects[0]})` : ''}
                          </Text>
                        </View>
                      )}
                      {currentVendor.rating && (
                        <View style={styles.swipeCardRating}>
                          <Feather name="star" size={13} color="#F59E0B" />
                          <Text style={[styles.swipeCardRatingText, { color: theme.text }]}>{currentVendor.rating.toFixed(1)}</Text>
                          <Text style={[styles.swipeCardReviews, { color: theme.textTertiary }]}>({currentVendor.reviewCount || 0})</Text>
                        </View>
                      )}
                      {currentVendor.locationAddress && (
                        <View style={styles.swipeCardLocation}>
                          <Feather name="map-pin" size={12} color={theme.textTertiary} />
                          <Text style={[styles.swipeCardLocationText, { color: theme.textSecondary }]} numberOfLines={1}>
                            {currentVendor.locationAddress}
                          </Text>
                        </View>
                      )}
                    </View>
                  </RNAnimated.View>
                  <View style={styles.swipeActions}>
                    <Pressable
                      style={[styles.swipeActionBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => setSwipeIndex(prev => prev + 1)}
                    >
                      <Feather name="x" size={24} color={Colors.error} />
                    </Pressable>
                    <Pressable
                      style={[styles.swipeActionBtn, styles.swipeActionBtnView, { backgroundColor: Colors.primary }]}
                      onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: currentVendor.userId } })}
                    >
                      <Feather name="eye" size={20} color="#FFF" />
                    </Pressable>
                    <Pressable
                      style={[styles.swipeActionBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                      onPress={() => setSwipeIndex(prev => prev + 1)}
                    >
                      <Feather name="bookmark" size={22} color={Colors.success} />
                    </Pressable>
                  </View>
                </View>
              );
            })()
          ) : vendors.length > 0 ? (
            <FlatList
              data={vendors}
              key={numColumns}
              numColumns={numColumns}
              contentContainerStyle={styles.resultsList}
              showsVerticalScrollIndicator={false}
              scrollEnabled={vendors.length > 0}
              keyExtractor={item => item.userId}
              renderItem={renderVendor}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching && !isFetchingNextPage}
                  onRefresh={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    refetch();
                  }}
                  tintColor={Colors.primary}
                  colors={[Colors.primary]}
                />
              }
              onEndReached={() => {
                if (hasNextPage && !isFetchingNextPage) fetchNextPage();
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                isFetchingNextPage ? (
                  <View style={styles.loadingMore}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={[styles.loadingMoreText, { color: theme.textSecondary }]}>Loading more...</Text>
                  </View>
                ) : null
              }
              testID="search-results"
            />
          ) : (
            <View style={styles.emptyState}>
              <Feather name="search" size={48} color={theme.textTertiary} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No results found</Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                {getEmptyMessage()}
              </Text>
              <Pressable style={styles.clearSearchBtn} onPress={clearSearch}>
                <Text style={styles.clearSearchBtnText}>Clear search</Text>
              </Pressable>
            </View>
          )}
        </>
      ) : (
        renderDiscoveryView()
      )}

      <Modal visible={showCountryModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => { setShowCountryModal(false); setCountrySearch(''); }}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: theme.text }]}>Country of origin</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Filter professionals by their country of origin
            </Text>
            <View style={[styles.countrySearchBox, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
              <Feather name="search" size={16} color={theme.textTertiary} />
              <TextInput
                style={[styles.countrySearchInput, { color: theme.text }]}
                placeholder="Search countries..."
                placeholderTextColor={theme.textTertiary}
                value={countrySearch}
                onChangeText={setCountrySearch}
              />
            </View>
            <ScrollView style={styles.modalList}>
              {filteredCountries.map(country => (
                <Pressable
                  key={country}
                  style={[styles.modalItem, { borderColor: theme.border }]}
                  onPress={() => toggleCountry(country)}
                >
                  <Text style={[styles.modalItemText, { color: theme.text }]}>{country}</Text>
                  <View style={[
                    styles.checkbox,
                    { borderColor: theme.border },
                    selectedCountries.includes(country) && styles.checkboxActive,
                  ]}>
                    {selectedCountries.includes(country) && (
                      <Feather name="check" size={14} color="#FFF" />
                    )}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalClearBtn, { borderColor: theme.border }]}
                onPress={() => setSelectedCountries([])}
              >
                <Text style={[styles.modalClearText, { color: theme.textSecondary }]}>Clear all</Text>
              </Pressable>
              <Pressable
                style={styles.modalApplyBtn}
                onPress={() => { setShowCountryModal(false); setCountrySearch(''); }}
              >
                <Text style={styles.modalApplyText}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showServiceModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowServiceModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: theme.text }]}>Service Type</Text>
            <ScrollView style={styles.modalList}>
              <Pressable
                style={[styles.modalItem, { borderColor: theme.border }]}
                onPress={() => { setSelectedService(null); setShowServiceModal(false); }}
              >
                <Text style={[styles.modalItemText, { color: theme.text }]}>All Services</Text>
                {!selectedService && <Feather name="check" size={18} color={Colors.primary} />}
              </Pressable>
              {SERVICE_TYPES.map(svc => (
                <Pressable
                  key={svc}
                  style={[styles.modalItem, { borderColor: theme.border }]}
                  onPress={() => { setSelectedService(svc); setShowServiceModal(false); }}
                >
                  <Text style={[styles.modalItemText, { color: theme.text }]}>{svc}</Text>
                  {selectedService === svc && <Feather name="check" size={18} color={Colors.primary} />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showSortModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowSortModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: theme.text }]}>Sort By</Text>
            <ScrollView style={styles.modalList}>
              {SORT_OPTIONS.map(opt => (
                <Pressable
                  key={opt.key}
                  style={[styles.modalItem, { borderColor: theme.border }]}
                  onPress={() => { setSortBy(opt.key); setShowSortModal(false); }}
                >
                  <Text style={[styles.modalItemText, { color: theme.text }]}>{opt.label}</Text>
                  {sortBy === opt.key && <Feather name="check" size={18} color={Colors.primary} />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
  },
  clearAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.primary + '12',
  },
  clearAllText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  micBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersScroll: {
    maxHeight: 56,
  },
  filtersContent: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  filterChipTextActive: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: '#FFFFFF',
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  resultsCount: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  resultsList: {
    padding: 20,
    paddingBottom: 100,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  clearSearchBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.primary,
  },
  clearSearchBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  discoveryContainer: {
    flex: 1,
  },
  discoveryContent: {
    paddingTop: 8,
  },
  discoverySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  discoverySectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  featuredScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  featuredCard: {
    width: 200,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginRight: 12,
  },
  featuredCardImage: {
    width: '100%',
    height: 120,
  },
  featuredCardImagePlaceholder: {
    width: '100%',
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredCardBody: {
    padding: 12,
    gap: 4,
  },
  featuredNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredCardName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  featuredCardServices: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  featuredCardRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  featuredCardRatingText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  featuredCardReviewCount: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  featuredCardLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  featuredCardLocationText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  featuredLoading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  featuredEmpty: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  featuredEmptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  recentVendorsList: {
    paddingHorizontal: 20,
  },
  recentVendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  recentVendorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  recentVendorAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentVendorInfo: {
    flex: 1,
    gap: 2,
  },
  recentVendorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recentVendorName: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  recentVendorServices: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  recentVendorRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginRight: 4,
  },
  recentVendorRatingText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  discoveryPromo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 24,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  discoveryPromoIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discoveryPromoContent: {
    flex: 1,
    gap: 2,
  },
  discoveryPromoTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  discoveryPromoSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'web' ? 34 : 34,
    maxHeight: '70%',
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
  },
  modalList: {
    maxHeight: 400,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  modalItemText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  countrySearchBox: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  countrySearchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    padding: 0,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  modalClearBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalClearText: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  modalApplyBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalApplyText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  resultsActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  viewToggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 16,
  },
  swipeHint: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  swipeCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  swipeLabel: {
    position: 'absolute',
    top: 20,
    zIndex: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
  },
  swipeLabelLike: {
    right: 20,
    borderColor: Colors.success,
    backgroundColor: Colors.success + '20',
  },
  swipeLabelPass: {
    left: 20,
    borderColor: Colors.error,
    backgroundColor: Colors.error + '20',
  },
  swipeLabelText: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#FFF',
  },
  swipeCardImage: {
    width: '100%',
    height: 220,
  },
  swipeCardImagePlaceholder: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeCardBody: {
    padding: 16,
    gap: 6,
  },
  swipeCardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swipeCardName: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    flex: 1,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  verifiedText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  swipeCardServices: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  swipeCardLangs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swipeCardLangText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  swipeCardRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swipeCardRatingText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  swipeCardReviews: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  swipeCardLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swipeCardLocationText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  swipeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  swipeActionBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeActionBtnView: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 0,
  },
});
