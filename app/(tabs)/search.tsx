import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { getApiUrl, getAuthToken } from '@/lib/query-client';

const BLUE = '#1877F2';
const BG = '#F0F2F5';

const CATEGORIES = [
  { key: '', label: 'All' },
  { key: 'legal', label: 'Legal' },
  { key: 'health', label: 'Health' },
  { key: 'finance', label: 'Finance' },
  { key: 'beauty', label: 'Beauty' },
  { key: 'food_catering', label: 'Food' },
  { key: 'education', label: 'Education' },
  { key: 'real_estate', label: 'Real Estate' },
  { key: 'immigration', label: 'Immigration' },
  { key: 'technology', label: 'Tech' },
];

interface Vendor {
  userId: string;
  businessName: string | null;
  services: string[] | null;
  photoUrl: string | null;
  userAvatar: string | null;
  rating: number | null;
  reviewCount: number | null;
  userName: string;
  communities: Array<{ id: string; name: string; color: string }>;
  subscriptionTier: string | null;
  isVerified: boolean | null;
  isOpenNow?: boolean;
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const webTop = Platform.OS === 'web' ? 67 : 0;
  const { q: initialQ, category: initialCat } = useLocalSearchParams<{ q?: string; category?: string }>();
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState(initialQ || '');
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ || '');
  const [activeCategory, setActiveCategory] = useState(initialCat || '');

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(text), 400);
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ['/api/vendors', debouncedQuery, activeCategory],
    initialPageParam: 1,
    getNextPageParam: (last: any) =>
      last?.pagination?.page < last?.pagination?.totalPages ? last.pagination.page + 1 : undefined,
    queryFn: async ({ pageParam }: { pageParam: number }) => {
      const base = getApiUrl();
      const token = await getAuthToken();
      const url = new URL('/api/vendors', base);
      url.searchParams.set('page', String(pageParam));
      url.searchParams.set('limit', '12');
      url.searchParams.set('sort', 'highest_rated');
      if (debouncedQuery) url.searchParams.set('q', debouncedQuery);
      if (activeCategory) url.searchParams.set('category', activeCategory);
      const res = await fetch(url.toString(), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      if (!res.ok) throw new Error('Failed to fetch vendors');
      return res.json();
    },
  });

  const vendors: Vendor[] = data?.pages.flatMap((p: any) => p.vendors || []) ?? [];
  const featured = vendors[0];
  const gridVendors = vendors.slice(1);

  const renderGridCard = ({ item }: { item: Vendor }) => {
    const name = item.businessName || item.userName;
    const role = item.services?.[0] || 'Professional';
    const category = item.services?.[1] || item.services?.[0] || '';
    const photo = item.photoUrl || item.userAvatar;
    return (
      <Pressable style={s.gridCard} onPress={() => router.push(`/vendor/${item.userId}`)}>
        <View style={s.gridCardInner}>
          {item.isOpenNow && (
            <View style={s.onlineDot}>
              <View style={s.onlineDotInner} />
              <Text style={s.onlineText}>Online</Text>
            </View>
          )}
          {photo ? (
            <Image source={{ uri: photo }} style={s.gridAvatar} contentFit="cover" />
          ) : (
            <View style={[s.gridAvatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 20 }}>{name[0]?.toUpperCase()}</Text>
            </View>
          )}
          <Text style={s.gridName} numberOfLines={1}>{name}</Text>
          <Text style={s.gridRole} numberOfLines={1}>{role}</Text>
          {item.rating && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 }}>
              <Text style={s.gridStar}>★ {item.rating.toFixed(1)}</Text>
              {item.reviewCount ? <Text style={s.gridReviews}>· {item.reviewCount}</Text> : null}
            </View>
          )}
          {category ? (
            <View style={[s.categoryPill, { backgroundColor: BLUE + '12' }]}>
              <Text style={[s.categoryPillText, { color: BLUE }]}>{category}</Text>
            </View>
          ) : null}
        </View>
        <Pressable style={s.gridViewBtn} onPress={() => router.push(`/vendor/${item.userId}`)}>
          <Text style={[s.gridViewBtnText, { color: BLUE }]}>View Profile</Text>
        </Pressable>
      </Pressable>
    );
  };

  return (
    <View style={[s.container, { backgroundColor: '#fff' }]}>
      {/* ── HEADER ── */}
      <View style={[s.header, { paddingTop: insets.top + webTop + 8 }]}>
        <Text style={s.title}>Explore</Text>
        <View style={s.searchRow}>
          <View style={s.searchBar}>
            <Feather name="search" size={16} color="#9CA3AF" />
            <TextInput
              ref={inputRef}
              style={s.searchInput}
              placeholder="Search professionals…"
              placeholderTextColor="#9CA3AF"
              value={query}
              onChangeText={handleQueryChange}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
          </View>
          <Pressable
            style={[s.filterBtn, { backgroundColor: BLUE }]}
            onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
          >
            <Feather name="sliders" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* ── CATEGORY FILTERS ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.catScroll}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}
      >
        {CATEGORIES.map(c => (
          <Pressable
            key={c.key}
            style={[s.catPill, { backgroundColor: activeCategory === c.key ? BLUE : '#F3F4F6' }]}
            onPress={() => { setActiveCategory(c.key); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
          >
            <Text style={[s.catPillText, { color: activeCategory === c.key ? '#fff' : '#374151' }]}>{c.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* ── VENDOR LIST ── */}
      {isLoading ? (
        <View style={s.loading}>
          <ActivityIndicator color={BLUE} size="large" />
        </View>
      ) : (
        <FlatList
          data={vendors}
          keyExtractor={v => v.userId}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={BLUE} />}
          contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 90, paddingTop: 4 }}
          onEndReached={() => { if (hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            featured ? (
              <Pressable style={s.featuredCard} onPress={() => router.push(`/vendor/${featured.userId}`)}>
                <View style={s.featuredCover}>
                  <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600&q=80' }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                  <View style={s.featuredOverlay} />
                  <View style={s.topPickBadge}>
                    <Text style={s.topPickText}>⭐ TOP PICK</Text>
                  </View>
                </View>
                <View style={s.featuredBody}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: -28 }}>
                    <View style={{ marginRight: 12 }}>
                      {featured.photoUrl || featured.userAvatar ? (
                        <Image
                          source={{ uri: (featured.photoUrl || featured.userAvatar)! }}
                          style={s.featuredAvatar}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={[s.featuredAvatar, { backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' }]}>
                          <Text style={{ color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 22 }}>
                            {(featured.businessName || featured.userName)[0]?.toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={s.featuredVerified}>
                        <Feather name="check" size={8} color="#fff" />
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.featuredName} numberOfLines={1}>{featured.businessName || featured.userName}</Text>
                      <Text style={s.featuredRole} numberOfLines={1}>{featured.services?.[0] || 'Professional'}</Text>
                    </View>
                    <Pressable style={[s.featuredViewBtn, { backgroundColor: BLUE }]} onPress={() => router.push(`/vendor/${featured.userId}`)}>
                      <Text style={s.featuredViewBtnText}>View</Text>
                    </Pressable>
                  </View>
                  <View style={s.featuredMeta}>
                    {featured.rating && (
                      <Text style={s.featuredRating}>★★★★★ {featured.rating.toFixed(1)}</Text>
                    )}
                    {featured.reviewCount ? (
                      <Text style={s.featuredReviews}>({featured.reviewCount} reviews)</Text>
                    ) : null}
                    <View style={{ flex: 1 }} />
                    {featured.communities?.slice(0, 2).map(c => (
                      <View key={c.id} style={[s.commPill, { backgroundColor: BLUE + '14' }]}>
                        <Text style={[s.commPillText, { color: BLUE }]}>{c.name}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <View style={[s.sectionHeader, { paddingHorizontal: 16, paddingTop: 4 }]}>
                  <View>
                    <Text style={s.sectionTitle}>Professionals near you</Text>
                    <Text style={s.sectionSub}>Trusted by your communities</Text>
                  </View>
                  <Pressable style={s.sortBtn}>
                    <Feather name="filter" size={14} color="#374151" />
                    <Text style={s.sortBtnText}>Filter</Text>
                  </Pressable>
                </View>
              </Pressable>
            ) : null
          }
          numColumns={2}
          columnWrapperStyle={{ paddingHorizontal: 12, gap: 12, marginBottom: 12 }}
          renderItem={renderGridCard}
          ListEmptyComponent={
            !isLoading ? (
              <View style={s.emptyWrap}>
                <Feather name="search" size={40} color="#D1D5DB" />
                <Text style={s.emptyTitle}>No professionals found</Text>
                <Text style={s.emptySub}>Try a different search or category</Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator color={BLUE} />
              </View>
            ) : vendors.length > 4 ? (
              <Pressable style={s.discoveryBanner} onPress={() => router.push('/(tabs)/search')}>
                <View style={{ flex: 1 }}>
                  <Text style={s.discoveryTitle}>Try Discovery Mode</Text>
                  <Text style={s.discoverySub}>Browse professionals matched to your communities</Text>
                </View>
                <Pressable style={s.discoveryBtn} onPress={() => router.push('/(tabs)/search')}>
                  <Text style={[s.discoveryBtnText, { color: BLUE }]}>Explore →</Text>
                </Pressable>
              </Pressable>
            ) : null
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 10,
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#111827', marginBottom: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F3F4F6', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12,
  },
  searchInput: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14, color: '#111827' },
  filterBtn: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  catScroll: { borderBottomWidth: 1, borderBottomColor: '#F9FAFB', maxHeight: 58, flexGrow: 0 },
  catPill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24, height: 36 },
  catPillText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  featuredCard: { marginHorizontal: 16, marginTop: 16, marginBottom: 8, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#F3F4F6', backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 3 },
  featuredCover: { height: 120, position: 'relative', justifyContent: 'flex-start', paddingTop: 12, paddingLeft: 12 },
  featuredOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  topPickBadge: { position: 'absolute', top: 12, left: 12, backgroundColor: '#F59E0B', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  topPickText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 11 },
  featuredBody: { paddingHorizontal: 16, paddingBottom: 14 },
  featuredAvatar: { width: 56, height: 56, borderRadius: 14, borderWidth: 3, borderColor: '#fff' },
  featuredVerified: { position: 'absolute', bottom: -2, right: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: BLUE, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  featuredName: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#111827' },
  featuredRole: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#6B7280', marginTop: 2 },
  featuredViewBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  featuredViewBtnText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 13 },
  featuredMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' },
  featuredRating: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#F59E0B' },
  featuredReviews: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#9CA3AF' },
  commPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  commPillText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingBottom: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F3F4F6', marginTop: 14 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#111827' },
  sectionSub: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#E5E7EB' },
  sortBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#374151' },
  gridCard: { flex: 1, borderRadius: 20, borderWidth: 1, borderColor: '#F3F4F6', overflow: 'hidden', backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  gridCardInner: { padding: 14, paddingBottom: 10 },
  onlineDot: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  onlineDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' },
  onlineText: { fontFamily: 'Inter_600SemiBold', fontSize: 10, color: '#22C55E' },
  gridAvatar: { width: 56, height: 56, borderRadius: 14, marginBottom: 10 },
  gridName: { fontFamily: 'Inter_700Bold', fontSize: 13, color: '#111827', marginBottom: 2 },
  gridRole: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#6B7280' },
  gridStar: { fontFamily: 'Inter_600SemiBold', fontSize: 11, color: '#F59E0B' },
  gridReviews: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#9CA3AF' },
  categoryPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginTop: 6 },
  categoryPillText: { fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  gridViewBtn: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F3F4F6', alignItems: 'center' },
  gridViewBtnText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  emptyWrap: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#374151' },
  emptySub: { fontFamily: 'Inter_400Regular', fontSize: 14, color: '#9CA3AF' },
  discoveryBanner: {
    margin: 16, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: BLUE,
  },
  discoveryTitle: { fontFamily: 'Inter_700Bold', fontSize: 15, color: '#fff', marginBottom: 3 },
  discoverySub: { fontFamily: 'Inter_400Regular', fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  discoveryBtn: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  discoveryBtnText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
});
