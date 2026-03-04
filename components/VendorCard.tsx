import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { VendorProfile } from '@/lib/data';
import { useApp } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { useToast } from '@/components/Toast';

interface VendorCardProps {
  vendor: VendorProfile;
  onPress: () => void;
  variant?: 'full' | 'compact';
}

export function VendorCard({ vendor, onPress, variant = 'full' }: VendorCardProps) {
  const { toggleSavedVendor, isVendorSaved } = useApp();
  const theme = useTheme();
  const { showToast } = useToast();
  const saved = isVendorSaved(vendor.id);

  const handleSave = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    toggleSavedVendor(vendor.id);
    if (!saved) {
      showToast(`${vendor.name} saved to favorites`, 'success');
    } else {
      showToast(`${vendor.name} removed from favorites`, 'info');
    }
  };

  if (variant === 'compact') {
    return (
      <Pressable
        style={({ pressed }) => [
          styles.compactCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
          pressed && { transform: [{ scale: 0.98 }] },
        ]}
        onPress={onPress}
      >
        <Image source={{ uri: vendor.avatar }} style={styles.compactAvatar} />
        {vendor.isVerified && (
          <View style={styles.compactVerify}>
            <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.primary} />
          </View>
        )}
        <Text style={[styles.compactName, { color: theme.text }]} numberOfLines={1}>{vendor.name}</Text>
        <Text style={[styles.compactTitle, { color: theme.textSecondary }]} numberOfLines={1}>{vendor.title}</Text>
        <View style={styles.compactRating}>
          <Feather name="star" size={12} color="#F59E0B" />
          <Text style={[styles.compactRatingText, { color: theme.text }]}>{vendor.rating}</Text>
        </View>
        <View style={styles.compactLanguages}>
          {vendor.languages.slice(0, 2).map(lang => (
            <View key={lang} style={[styles.langTag, { backgroundColor: Colors.primary + '12' }]}>
              <Text style={[styles.langTagText, { color: Colors.primary }]}>{lang}</Text>
            </View>
          ))}
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
        pressed && { transform: [{ scale: 0.99 }] },
      ]}
      onPress={onPress}
    >
      <View style={styles.cardTop}>
        <Image source={{ uri: vendor.avatar }} style={styles.avatar} />
        <View style={styles.cardInfo}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>{vendor.name}</Text>
            {vendor.isVerified && (
              <MaterialCommunityIcons name="check-decagram" size={18} color={Colors.primary} />
            )}
          </View>
          <Text style={[styles.title, { color: theme.textSecondary }]} numberOfLines={1}>{vendor.title}</Text>
          <View style={styles.ratingRow}>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map(i => (
                <Feather
                  key={i}
                  name="star"
                  size={13}
                  color={i <= Math.floor(vendor.rating) ? '#F59E0B' : '#D1D5DB'}
                />
              ))}
            </View>
            <Text style={[styles.ratingText, { color: theme.textSecondary }]}>
              {vendor.rating} ({vendor.reviewCount})
            </Text>
          </View>
        </View>
        <View style={styles.cardActions}>
          <Pressable onPress={handleSave} hitSlop={8}>
            <Feather name="heart" size={20} color={saved ? '#EF4444' : theme.textTertiary} />
          </Pressable>
          {vendor.matchScore > 0 && (
            <View style={[styles.matchBadge, { backgroundColor: Colors.accent + '15' }]}>
              <Text style={styles.matchText}>{vendor.matchScore}%</Text>
            </View>
          )}
        </View>
      </View>

      <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
        {vendor.description}
      </Text>

      <View style={styles.cardMeta}>
        <View style={styles.metaRow}>
          {vendor.languages.slice(0, 3).map(lang => (
            <View key={lang} style={[styles.langTag, { backgroundColor: Colors.primary + '12' }]}>
              <Text style={[styles.langTagText, { color: Colors.primary }]}>{lang}</Text>
            </View>
          ))}
        </View>
        <View style={styles.metaRight}>
          <View style={[styles.statusDot, { backgroundColor: vendor.isOpenNow ? Colors.success : '#EF4444' }]} />
          <Text style={[styles.statusText, { color: vendor.isOpenNow ? Colors.success : '#EF4444' }]}>
            {vendor.isOpenNow ? 'Open' : 'Closed'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  name: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    flexShrink: 1,
  },
  title: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stars: {
    flexDirection: 'row',
    gap: 1,
  },
  ratingText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  cardActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  matchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  matchText: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: Colors.accent,
  },
  description: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    marginBottom: 12,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  langTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  langTagText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  compactCard: {
    width: 150,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginRight: 10,
  },
  compactAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
  },
  compactVerify: {
    position: 'absolute',
    top: 60,
    right: 40,
  },
  compactName: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
    marginBottom: 2,
  },
  compactTitle: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginBottom: 6,
  },
  compactRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 8,
  },
  compactRatingText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  compactLanguages: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
