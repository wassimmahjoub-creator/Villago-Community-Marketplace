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
  Animated as RNAnimated,
} from 'react-native';
import { Audio } from 'expo-av';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { VendorSearchCard } from '@/components/VendorCard';
import { AnimatedListItem } from '@/components/AnimatedList';
import Colors from '@/constants/colors';
import { apiRequest, getApiUrl, getAuthToken } from '@/lib/query-client';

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
  locationAddress: string | null;
  locationLat: number | null;
  locationLng: number | null;
  phone: string | null;
  whatsapp: string | null;
  photoUrl: string | null;
  videoUrl: string | null;
  subscriptionTier: string | null;
  newcomerFriendly: boolean | null;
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
  const inputRef = useRef<TextInput>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCommunities, setSelectedCommunities] = useState<string[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('best_match');
  const [hasVideo, setHasVideo] = useState(false);
  const [newcomerFriendly, setNewcomerFriendly] = useState(false);
  const [nearMe, setNearMe] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showSortModal, setShowSortModal] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const webMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const pulseAnim = useRef(new RNAnimated.Value(1)).current;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;
  const numColumns = Platform.OS === 'web' && width >= 900 ? 3 : Platform.OS === 'web' && width >= 600 ? 2 : 1;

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

  const { data: communitiesData } = useQuery<{ communities: Array<{ id: string; name: string; type: string; color: string; icon: string }> }>({
    queryKey: ['/api/communities'],
  });

  const allCommunities = communitiesData?.communities || [];

  const buildSearchUrl = useCallback((pageParam: number) => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (selectedCommunities.length > 0) params.set('communities', selectedCommunities.join(','));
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
  }, [debouncedQuery, selectedCommunities, selectedService, sortBy, hasVideo, newcomerFriendly, nearMe, userLocation]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useInfiniteQuery<{ vendors: SearchVendor[]; total: number; page: number; hasMore: boolean }>({
    queryKey: ['/api/search', debouncedQuery, selectedCommunities, selectedService, sortBy, hasVideo, newcomerFriendly, nearMe, userLocation],
    queryFn: async ({ pageParam }) => {
      const url = buildSearchUrl(pageParam as number);
      const res = await apiRequest('GET', url);
      return res.json();
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.page + 1 : undefined,
  });

  const vendors = useMemo(() => {
    return data?.pages.flatMap(p => p.vendors) || [];
  }, [data]);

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

  const toggleCommunity = (id: string) => {
    setSelectedCommunities(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const getEmptyMessage = () => {
    const parts: string[] = [];
    if (debouncedQuery) parts.push(`"${debouncedQuery}"`);
    if (selectedCommunities.length > 0) {
      const names = selectedCommunities
        .map(id => allCommunities.find(c => c.id === id)?.name)
        .filter(Boolean);
      parts.push(names.join(', '));
    }
    if (selectedService) parts.push(selectedService.toLowerCase());

    const searchDesc = parts.length > 0 ? parts.join(' ') : 'your search';

    return `No results found for ${searchDesc}. Try expanding your search, selecting "Any community", or searching more broadly.`;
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

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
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
            selectedCommunities.length > 0 && styles.filterChipActive,
          ]}
          onPress={() => setShowCommunityModal(true)}
          testID="community-filter"
        >
          <Feather name="users" size={14} color={selectedCommunities.length > 0 ? '#FFF' : theme.text} />
          <Text style={[
            styles.filterChipText,
            { color: theme.text },
            selectedCommunities.length > 0 && styles.filterChipTextActive,
          ]}>
            {selectedCommunities.length > 0 ? `Communities (${selectedCommunities.length})` : 'Communities'}
          </Text>
          <Feather name="chevron-down" size={14} color={selectedCommunities.length > 0 ? '#FFF' : theme.textTertiary} />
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
        <Pressable style={styles.sortButton} onPress={() => setShowSortModal(true)}>
          <Feather name="sliders" size={16} color={theme.textSecondary} />
          <Text style={[styles.sortText, { color: theme.textSecondary }]}>
            {SORT_OPTIONS.find(s => s.key === sortBy)?.label || 'Sort'}
          </Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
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
        </View>
      )}

      <Modal visible={showCommunityModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowCommunityModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, { color: theme.text }]}>Select Communities</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Vendors matching ANY selected community will appear
            </Text>
            <ScrollView style={styles.modalList}>
              {allCommunities.map(community => (
                <Pressable
                  key={community.id}
                  style={[styles.modalItem, { borderColor: theme.border }]}
                  onPress={() => toggleCommunity(community.id)}
                >
                  <View style={[styles.communityDot, { backgroundColor: community.color }]} />
                  <Text style={[styles.modalItemText, { color: theme.text }]}>{community.name}</Text>
                  <View style={[
                    styles.checkbox,
                    { borderColor: theme.border },
                    selectedCommunities.includes(community.id) && styles.checkboxActive,
                  ]}>
                    {selectedCommunities.includes(community.id) && (
                      <Feather name="check" size={14} color="#FFF" />
                    )}
                  </View>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalClearBtn, { borderColor: theme.border }]}
                onPress={() => setSelectedCommunities([])}
              >
                <Text style={[styles.modalClearText, { color: theme.textSecondary }]}>Clear all</Text>
              </Pressable>
              <Pressable
                style={styles.modalApplyBtn}
                onPress={() => setShowCommunityModal(false)}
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
  communityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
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
});
