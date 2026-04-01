import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import { VendorCard } from '@/components/VendorCard';
import Colors from '@/constants/colors';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { getSavedVendors, savedVendors } = useApp();

  const saved = getSavedVendors();
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.replace('/(tabs)/profile')} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Saved</Text>
          <View style={{ width: 34 }} />
        </View>
        <Text style={[styles.headerCount, { color: theme.textSecondary }]}>
          {saved.length} professional{saved.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {saved.length > 0 ? (
        <FlatList
          data={saved}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          scrollEnabled={saved.length > 0}
          renderItem={({ item }) => (
            <VendorCard
              vendor={item}
              onPress={() => router.push({ pathname: '/vendor/[id]', params: { id: item.id } })}
            />
          )}
          keyExtractor={item => item.id}
        />
      ) : (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '12' }]}>
            <Feather name="bookmark" size={32} color={Colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No saved professionals</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Tap the heart icon on any professional to save them here for quick access
          </Text>
          <Pressable
            style={styles.browseButton}
            onPress={() => router.push('/(tabs)/search')}
          >
            <Text style={styles.browseButtonText}>Browse Professionals</Text>
          </Pressable>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    marginBottom: 2,
  },
  headerCount: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  list: {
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
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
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
  browseButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  browseButtonText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
});
