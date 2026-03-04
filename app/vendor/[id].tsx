import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { VENDORS, REVIEWS, CULTURAL_TAG_COLORS } from '@/lib/data';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';

export default function VendorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { toggleSavedVendor, isVendorSaved } = useApp();

  const vendor = VENDORS.find(v => v.id === id);
  const reviews = REVIEWS.filter(r => r.vendorId === id);
  const saved = vendor ? isVendorSaved(vendor.id) : false;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (!vendor) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8 }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
        </View>
        <View style={styles.emptyState}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Professional not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.topBarTitle, { color: theme.text }]}>Profile</Text>
        <View style={styles.topBarRight}>
          <Pressable
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.selectionAsync();
              toggleSavedVendor(vendor.id);
            }}
          >
            <Feather name="heart" size={22} color={saved ? '#EF4444' : theme.textSecondary} />
          </Pressable>
          <Pressable>
            <Feather name="share" size={22} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 0) + 100 }}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            <Image source={{ uri: vendor.avatar }} style={styles.avatar} />
            {vendor.isVerified && (
              <View style={styles.verifyBadge}>
                <MaterialCommunityIcons name="check-decagram" size={24} color={Colors.primary} />
              </View>
            )}
          </View>
          <Text style={[styles.vendorName, { color: theme.text }]}>{vendor.name}</Text>
          <Text style={[styles.vendorTitle, { color: theme.textSecondary }]}>{vendor.title}</Text>

          <View style={styles.langRow}>
            {vendor.languages.map(lang => (
              <View key={lang} style={[styles.langBadge, { backgroundColor: Colors.primary + '12' }]}>
                <Feather name="globe" size={12} color={Colors.primary} />
                <Text style={[styles.langText, { color: Colors.primary }]}>{lang}</Text>
              </View>
            ))}
          </View>

          <View style={styles.ratingSection}>
            <View style={styles.ratingStars}>
              {[1, 2, 3, 4, 5].map(i => (
                <Feather key={i} name="star" size={18} color={i <= Math.floor(vendor.rating) ? '#F59E0B' : '#D1D5DB'} />
              ))}
            </View>
            <Text style={[styles.ratingNumber, { color: theme.text }]}>{vendor.rating}</Text>
            <Text style={[styles.ratingCount, { color: theme.textSecondary }]}>({vendor.reviewCount} reviews)</Text>
          </View>

          <View style={styles.confirmRow}>
            <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.success} />
            <Text style={[styles.confirmText, { color: theme.textSecondary }]}>
              {vendor.communityConfirmations} community members confirm
            </Text>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <Pressable
            style={({ pressed }) => [styles.primaryAction, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({ pathname: '/booking', params: { id: vendor.id } });
            }}
          >
            <Feather name="calendar" size={18} color="#FFFFFF" />
            <Text style={styles.primaryActionText}>Book Appointment</Text>
          </Pressable>
          <View style={styles.secondaryActions}>
            <Pressable style={[styles.secondaryAction, { borderColor: theme.border }]}>
              <Feather name="message-circle" size={18} color={Colors.primary} />
              <Text style={[styles.secondaryActionText, { color: Colors.primary }]}>Message</Text>
            </Pressable>
            <Pressable
              style={[styles.secondaryAction, { borderColor: theme.border }]}
              onPress={() => Linking.openURL(`tel:${vendor.phone}`)}
            >
              <Feather name="phone" size={18} color={Colors.primary} />
              <Text style={[styles.secondaryActionText, { color: Colors.primary }]}>Call</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.section, { borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>About & Cultural Expertise</Text>
          <Text style={[styles.bioText, { color: theme.textSecondary }]}>{vendor.description}</Text>
          <View style={styles.expertiseTags}>
            {vendor.culturalExpertise.map(tag => (
              <View key={tag} style={[styles.expertiseTag, { backgroundColor: theme.surfaceSecondary }]}>
                <Text style={[styles.expertiseTagText, { color: theme.text }]}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.section, { borderColor: theme.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Community Reviews ({reviews.length})
            </Text>
          </View>

          {reviews.length > 0 ? (
            reviews.map(review => (
              <View key={review.id} style={[styles.reviewCard, { borderColor: theme.border }]}>
                <View style={styles.reviewHeader}>
                  <Image source={{ uri: review.userAvatar }} style={styles.reviewAvatar} />
                  <View style={styles.reviewMeta}>
                    <Text style={[styles.reviewName, { color: theme.text }]}>{review.userName}</Text>
                    <Text style={[styles.reviewDate, { color: theme.textTertiary }]}>{review.createdAt}</Text>
                  </View>
                  <View style={styles.reviewRating}>
                    {[1, 2, 3, 4, 5].map(i => (
                      <Feather key={i} name="star" size={12} color={i <= review.rating ? '#F59E0B' : '#D1D5DB'} />
                    ))}
                  </View>
                </View>
                <Text style={[styles.reviewContent, { color: theme.textSecondary }]}>{review.content}</Text>
                <View style={styles.culturalTags}>
                  {review.culturalTags.map(tag => (
                    <View key={tag} style={[styles.culturalTag, { backgroundColor: (CULTURAL_TAG_COLORS[tag] || Colors.primary) + '12' }]}>
                      <Text style={[styles.culturalTagText, { color: CULTURAL_TAG_COLORS[tag] || Colors.primary }]}>
                        {tag}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.noReviews}>
              <Feather name="message-square" size={24} color={theme.textTertiary} />
              <Text style={[styles.noReviewsText, { color: theme.textSecondary }]}>No reviews yet</Text>
            </View>
          )}
        </View>

        <View style={[styles.section, { borderColor: 'transparent' }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Details</Text>
          <View style={styles.detailRow}>
            <Feather name="map-pin" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>{vendor.location}</Text>
          </View>
          <View style={styles.detailRow}>
            <Feather name="phone" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>{vendor.phone}</Text>
          </View>
          <View style={styles.detailRow}>
            <Feather name="dollar-sign" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>
              {vendor.consultationFee > 0 ? `$${vendor.consultationFee} consultation` : 'Free consultation'}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <View style={[styles.statusDot, { backgroundColor: vendor.isOpenNow ? Colors.success : '#EF4444' }]} />
            <Text style={[styles.detailText, { color: vendor.isOpenNow ? Colors.success : '#EF4444' }]}>
              {vendor.isOpenNow ? 'Open Now' : 'Currently Closed'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    flex: 1,
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
  },
  topBarRight: {
    flexDirection: 'row',
    gap: 16,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  verifyBadge: {
    position: 'absolute',
    bottom: 0,
    right: -4,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 2,
  },
  vendorName: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    marginBottom: 4,
  },
  vendorTitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginBottom: 12,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  langBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  langText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  ratingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  ratingStars: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingNumber: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
  },
  ratingCount: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  confirmText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  actionsSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 10,
  },
  primaryAction: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopWidth: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 12,
  },
  bioText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 22,
    marginBottom: 16,
  },
  expertiseTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  expertiseTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  expertiseTagText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  reviewCard: {
    borderBottomWidth: 1,
    paddingBottom: 16,
    marginBottom: 16,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  reviewMeta: {
    flex: 1,
  },
  reviewName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  reviewDate: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  reviewRating: {
    flexDirection: 'row',
    gap: 1,
  },
  reviewContent: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 21,
    marginBottom: 10,
  },
  culturalTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  culturalTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  culturalTagText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  noReviews: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  noReviewsText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
