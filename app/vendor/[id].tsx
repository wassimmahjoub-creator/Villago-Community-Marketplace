import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/lib/store';
import Colors from '@/constants/colors';
import { apiRequest, queryClient } from '@/lib/query-client';

interface VendorCommunity {
  id: string;
  name: string;
  color: string;
  type: string;
}

interface ConfirmationCount {
  communityId: string;
  communityName: string;
  communityColor: string;
  count: number;
}

interface VendorDetail {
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
  communities: VendorCommunity[];
  confirmations: ConfirmationCount[];
  userConfirmations: Record<string, boolean>;
}

export default function VendorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { toggleSavedVendor, isVendorSaved, currentUser } = useApp();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const { data, isLoading, error } = useQuery<{ vendor: VendorDetail }>({
    queryKey: ['/api/vendors', id],
    enabled: !!id,
  });

  const vendor = data?.vendor;
  const saved = vendor ? isVendorSaved(vendor.userId) : false;

  const userCommunityIds = currentUser?.communities?.map(c => c.id) || [];

  const confirmMutation = useMutation({
    mutationFn: async ({ vendorId, communityId }: { vendorId: string; communityId: string }) => {
      const res = await apiRequest('POST', '/api/confirm-community', { vendorId, communityId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/vendors', id] });
      queryClient.invalidateQueries({ queryKey: ['/api/search'] });
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.topBarTitle, { color: theme.text }]}>Profile</Text>
          <View style={styles.topBarRight} />
        </View>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </View>
    );
  }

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

  const rating = vendor.rating || 0;
  const reviewCount = vendor.reviewCount || 0;
  const totalConfirmations = vendor.confirmations.reduce((sum, c) => sum + c.count, 0);

  const getConfirmationCount = (communityId: string) => {
    return vendor.confirmations.find(c => c.communityId === communityId)?.count || 0;
  };

  const handleContact = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (vendor.whatsapp) {
      const cleanNumber = vendor.whatsapp.replace(/[^0-9]/g, '');
      Linking.openURL(`https://wa.me/${cleanNumber}`);
    } else if (vendor.phone) {
      Linking.openURL(`tel:${vendor.phone}`);
    }
  };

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
              toggleSavedVendor(vendor.userId);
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
            <Image
              source={{ uri: vendor.photoUrl || vendor.userAvatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(vendor.userName) }}
              style={styles.avatar}
            />
            {vendor.subscriptionTier === 'premium' && (
              <View style={styles.verifyBadge}>
                <MaterialCommunityIcons name="check-decagram" size={24} color={Colors.primary} />
              </View>
            )}
          </View>
          <Text style={[styles.vendorName, { color: theme.text }]}>{vendor.businessName || vendor.userName}</Text>
          <Text style={[styles.vendorTitle, { color: theme.textSecondary }]}>
            {vendor.services?.join(', ') || 'Professional'}
          </Text>

          {vendor.languages && vendor.languages.length > 0 && (
            <View style={styles.langRow}>
              {vendor.languages.map(lang => (
                <View key={lang} style={[styles.langBadge, { backgroundColor: Colors.primary + '12' }]}>
                  <Feather name="globe" size={12} color={Colors.primary} />
                  <Text style={[styles.langText, { color: Colors.primary }]}>{lang}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.ratingSection}>
            <View style={styles.ratingStars}>
              {[1, 2, 3, 4, 5].map(i => (
                <Feather key={i} name="star" size={18} color={i <= Math.floor(rating) ? '#F59E0B' : '#D1D5DB'} />
              ))}
            </View>
            <Text style={[styles.ratingNumber, { color: theme.text }]}>{rating.toFixed(1)}</Text>
            <Text style={[styles.ratingCount, { color: theme.textSecondary }]}>({reviewCount} reviews)</Text>
          </View>

          {totalConfirmations > 0 && (
            <View style={styles.confirmRow}>
              <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.success} />
              <Text style={[styles.confirmText, { color: theme.textSecondary }]}>
                {totalConfirmations} community confirmation{totalConfirmations !== 1 ? 's' : ''}
              </Text>
            </View>
          )}

          {vendor.newcomerFriendly && (
            <View style={[styles.newcomerBadge, { backgroundColor: Colors.secondary + '15' }]}>
              <Feather name="compass" size={14} color={Colors.secondary} />
              <Text style={[styles.newcomerText, { color: Colors.secondary }]}>Newcomer-friendly</Text>
            </View>
          )}
        </View>

        <View style={styles.actionsSection}>
          <Pressable
            style={({ pressed }) => [styles.primaryAction, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
            onPress={handleContact}
          >
            <Feather name={vendor.whatsapp ? 'message-circle' : 'phone'} size={18} color="#FFFFFF" />
            <Text style={styles.primaryActionText}>
              {vendor.whatsapp ? 'WhatsApp' : 'Call'}
            </Text>
          </Pressable>
          <View style={styles.secondaryActions}>
            {vendor.phone && (
              <Pressable
                style={[styles.secondaryAction, { borderColor: theme.border }]}
                onPress={() => Linking.openURL(`tel:${vendor.phone}`)}
              >
                <Feather name="phone" size={18} color={Colors.primary} />
                <Text style={[styles.secondaryActionText, { color: Colors.primary }]}>Call</Text>
              </Pressable>
            )}
            <Pressable
              style={[styles.secondaryAction, { borderColor: theme.border }]}
              onPress={() => router.push({ pathname: '/booking', params: { id: vendor.userId } })}
            >
              <Feather name="calendar" size={18} color={Colors.primary} />
              <Text style={[styles.secondaryActionText, { color: Colors.primary }]}>Book</Text>
            </Pressable>
          </View>
        </View>

        {vendor.communities.length > 0 && (
          <View style={[styles.section, { borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Community Confirmations</Text>
            <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>
              Community members confirm this professional serves their community
            </Text>
            {vendor.communities.map(comm => {
              const count = getConfirmationCount(comm.id);
              const userBelongs = userCommunityIds.includes(comm.id);
              const userConfirmed = vendor.userConfirmations[comm.id] === true;

              return (
                <View key={comm.id} style={[styles.confirmationItem, { borderColor: theme.border }]}>
                  <View style={styles.confirmationInfo}>
                    <View style={[styles.communityDot, { backgroundColor: comm.color }]} />
                    <Text style={[styles.communityName, { color: theme.text }]}>{comm.name}</Text>
                    {count > 0 && (
                      <View style={[styles.countBadge, { backgroundColor: Colors.success + '15' }]}>
                        <Feather name="check-circle" size={12} color={Colors.success} />
                        <Text style={[styles.countText, { color: Colors.success }]}>{count}</Text>
                      </View>
                    )}
                  </View>
                  {userBelongs && !userConfirmed && (
                    <Pressable
                      style={[styles.confirmBtn, confirmMutation.isPending && styles.confirmBtnDisabled]}
                      onPress={() => {
                        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        confirmMutation.mutate({ vendorId: vendor.userId, communityId: comm.id });
                      }}
                      disabled={confirmMutation.isPending}
                    >
                      <Text style={styles.confirmBtnText}>Confirm</Text>
                    </Pressable>
                  )}
                  {userConfirmed && (
                    <View style={styles.confirmedBadge}>
                      <Feather name="check" size={14} color={Colors.success} />
                      <Text style={[styles.confirmedText, { color: Colors.success }]}>Confirmed</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={[styles.section, { borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Details</Text>
          {vendor.locationAddress && (
            <View style={styles.detailRow}>
              <Feather name="map-pin" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.textSecondary }]}>{vendor.locationAddress}</Text>
            </View>
          )}
          {vendor.phone && (
            <View style={styles.detailRow}>
              <Feather name="phone" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.textSecondary }]}>{vendor.phone}</Text>
            </View>
          )}
          {vendor.whatsapp && (
            <View style={styles.detailRow}>
              <Feather name="message-circle" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.textSecondary }]}>WhatsApp: {vendor.whatsapp}</Text>
            </View>
          )}
          {vendor.subscriptionTier && (
            <View style={styles.detailRow}>
              <Feather name="award" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.textSecondary }]}>
                {vendor.subscriptionTier.charAt(0).toUpperCase() + vendor.subscriptionTier.slice(1)} member
              </Text>
            </View>
          )}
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
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    textAlign: 'center',
  },
  vendorTitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    marginBottom: 12,
    textAlign: 'center',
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
    marginBottom: 8,
  },
  confirmText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  newcomerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  newcomerText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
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
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
    lineHeight: 18,
  },
  confirmationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  confirmationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  communityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  communityName: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
  confirmedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  confirmedText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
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
});
