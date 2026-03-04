import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { VENDORS } from '@/lib/data';
import { VendorCard } from '@/components/VendorCard';
import { AnimatedListItem } from '@/components/AnimatedList';
import Colors from '@/constants/colors';

const FILTER_OPTIONS = ['Open Now', 'Verified', 'Top Rated', 'Nearby'];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const params = useLocalSearchParams<{ category?: string }>();
  const [query, setQuery] = useState(params.category || '');
  const [activeFilters, setActiveFilters] = useState<string[]>(
    params.category ? [params.category] : []
  );
  const inputRef = useRef<TextInput>(null);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const toggleFilter = (filter: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setActiveFilters(prev =>
      prev.includes(filter) ? prev.filter(f => f !== filter) : [...prev, filter]
    );
  };

  const removeFilter = (filter: string) => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    setActiveFilters(prev => prev.filter(f => f !== filter));
  };

  const filteredVendors = VENDORS.filter(v => {
    const matchesQuery = !query ||
      v.name.toLowerCase().includes(query.toLowerCase()) ||
      v.title.toLowerCase().includes(query.toLowerCase()) ||
      v.services.some(s => s.toLowerCase().includes(query.toLowerCase())) ||
      v.description.toLowerCase().includes(query.toLowerCase());

    const matchesFilters = activeFilters.every(f => {
      if (f === 'Open Now') return v.isOpenNow;
      if (f === 'Verified') return v.isVerified;
      if (f === 'Top Rated') return v.rating >= 4.7;
      if (f === 'Nearby') return true;
      return v.services.some(s => s.toLowerCase().includes(f.toLowerCase())) ||
        v.title.toLowerCase().includes(f.toLowerCase());
    });

    return matchesQuery && matchesFilters;
  }).sort((a, b) => b.matchScore - a.matchScore);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.surfaceSecondary, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textTertiary} />
          <TextInput
            ref={inputRef}
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search services, professionals..."
            placeholderTextColor={theme.textTertiary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Feather name="x" size={18} color={theme.textTertiary} />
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
        {activeFilters.filter(f => !FILTER_OPTIONS.includes(f)).map(filter => (
          <Pressable
            key={filter}
            style={[styles.filterChip, styles.filterChipActive]}
            onPress={() => removeFilter(filter)}
          >
            <Text style={styles.filterChipTextActive}>{filter}</Text>
            <Feather name="x" size={14} color="#FFFFFF" />
          </Pressable>
        ))}
        {FILTER_OPTIONS.map(filter => (
          <Pressable
            key={filter}
            style={[
              styles.filterChip,
              { backgroundColor: theme.surface, borderColor: theme.border },
              activeFilters.includes(filter) && styles.filterChipActive,
            ]}
            onPress={() => toggleFilter(filter)}
          >
            <Text style={[
              styles.filterChipText,
              { color: theme.text },
              activeFilters.includes(filter) && styles.filterChipTextActive,
            ]}>
              {filter}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={[styles.resultsHeader, { borderBottomColor: theme.border }]}>
        <Text style={[styles.resultsCount, { color: theme.textSecondary }]}>
          {filteredVendors.length} result{filteredVendors.length !== 1 ? 's' : ''}
        </Text>
        <Pressable style={styles.sortButton}>
          <Feather name="sliders" size={16} color={theme.textSecondary} />
          <Text style={[styles.sortText, { color: theme.textSecondary }]}>Sort</Text>
        </Pressable>
      </View>

      {filteredVendors.length > 0 ? (
        <FlatList
          data={filteredVendors}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          scrollEnabled={filteredVendors.length > 0}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => (
            <AnimatedListItem index={index}>
              <VendorCard
                vendor={item}
                onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: item.id } })}
              />
            </AnimatedListItem>
          )}
        />
      ) : (
        <View style={styles.emptyState}>
          <Feather name="search" size={48} color={theme.textTertiary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No results found</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Try expanding your search or adjusting filters
          </Text>
        </View>
      )}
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
  filtersScroll: {
    maxHeight: 52,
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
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
});
