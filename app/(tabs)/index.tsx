import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  Animated as RNAnimated,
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

const HERO_WORDS = ['your culture', 'your language', 'your journey'];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { currentUser } = useApp();
  const [wordIndex, setWordIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showCommunityPicker, setShowCommunityPicker] = useState(false);
  const wordFade = useRef(new RNAnimated.Value(1)).current;
  const userCommunities = currentUser?.communities || [];

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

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

  const featuredVendors = VENDORS.filter(v => v.isVerified).slice(0, 4);
  const topRated = [...VENDORS].sort((a, b) => b.rating - a.rating).slice(0, 3);

  const handleCategoryPress = (name: string) => {
    router.push({ pathname: '/(tabs)/search', params: { category: name } });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.logoText}>Lynky</Text>
          <Pressable
            style={[styles.communityDropdown, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
            onPress={() => setShowCommunityPicker(!showCommunityPicker)}
          >
            <Feather name="users" size={13} color={Colors.primary} />
            <Text style={[styles.communityDropdownText, { color: theme.text }]} numberOfLines={1}>
              {userCommunities.length > 0
                ? (userCommunities.find(c => c.isPrimary)?.name || userCommunities[0].name)
                : 'Communities'}
            </Text>
            <Feather name="chevron-down" size={13} color={theme.textTertiary} />
          </Pressable>
        </View>
        <Pressable style={[styles.headerIcon, { backgroundColor: theme.surfaceSecondary }]}>
          <Feather name="bell" size={20} color={theme.textSecondary} />
        </Pressable>
      </View>

      {showCommunityPicker && userCommunities.length > 0 && (
        <View style={[styles.communityPickerOverlay, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {userCommunities.map(c => (
            <Pressable
              key={c.id}
              style={[styles.communityPickerItem, { borderBottomColor: theme.border }]}
              onPress={() => {
                setShowCommunityPicker(false);
                router.push({ pathname: '/(tabs)/search', params: { community: c.id } });
              }}
            >
              <View style={[styles.communityDot, { backgroundColor: c.color }]} />
              <Text style={[styles.communityPickerText, { color: theme.text }]}>{c.name}</Text>
              {c.isPrimary && (
                <View style={[styles.primaryBadge, { backgroundColor: Colors.primary + '15' }]}>
                  <Text style={[styles.primaryBadgeText, { color: Colors.primary }]}>Primary</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={[styles.searchBar, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}
          onPress={() => router.push('/(tabs)/search')}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    fontSize: 30,
    fontFamily: 'Inter_700Bold',
    color: '#F08C6A',
    letterSpacing: -0.5,
  },
  communityDropdown: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 160,
  },
  communityDropdownText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    flexShrink: 1,
  },
  communityPickerOverlay: {
    marginHorizontal: 20,
    marginTop: 4,
    zIndex: 100,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden' as const,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  communityPickerItem: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  communityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  communityPickerText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    flex: 1,
  },
  primaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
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
  searchPlaceholder: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingVertical: 28,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 24,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 32,
  },
  heroHighlight: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
  seeAll: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  horizontalList: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  topRatedList: {
    paddingHorizontal: 20,
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    zIndex: 10,
  },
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
