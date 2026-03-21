import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform, Linking } from 'react-native';
import { Image } from 'expo-image';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import { VendorProfile } from '@/lib/data';
import { useApp } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { useToast } from '@/components/Toast';
import { apiRequest } from '@/lib/query-client';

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

interface SearchVendor {
  userId: string;
  businessName: string | null;
  services: string[] | null;
  languages: string[] | null;
  dialects: string[] | null;
  locationAddress: string | null;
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

interface VendorSearchCardProps {
  vendor: SearchVendor;
  onPress: () => void;
  showDistance?: boolean;
}

export function VendorSearchCard({ vendor, onPress, showDistance }: VendorSearchCardProps) {
  const { toggleSavedVendor, isVendorSaved, currentUser } = useApp();
  const theme = useTheme();
  const { showToast } = useToast();
  const saved = isVendorSaved(vendor.userId);
  const rating = vendor.rating || 0;
  const reviewCount = vendor.reviewCount || 0;

  const handleSave = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync();
    toggleSavedVendor(vendor.userId);
    const name = vendor.businessName || vendor.userName;
    if (!saved) {
      showToast(`${name} saved to favorites`, 'success');
    } else {
      showToast(`${name} removed from favorites`, 'info');
    }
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

  const handleMessage = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiRequest('POST', '/api/dm/conversations', { vendorId: vendor.userId });
      router.push({ pathname: '/dm/[id]', params: { id: res.conversation.id } });
    } catch {
      showToast('Could not open conversation', 'error');
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        searchStyles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
        pressed && { transform: [{ scale: 0.99 }] },
      ]}
      onPress={onPress}
      testID={`vendor-card-${vendor.userId}`}
    >
      <View style={searchStyles.cardTop}>
        <View>
          <Image
            source={{ uri: vendor.photoUrl || vendor.userAvatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(vendor.userName) }}
            style={searchStyles.avatar}
          />
          {!!vendor.videoUrl && (
            <View style={searchStyles.videoIndicator}>
              <Feather name="video" size={10} color="#FFF" />
            </View>
          )}
        </View>
        <View style={searchStyles.cardInfo}>
          <View style={searchStyles.nameRow}>
            <Text style={[searchStyles.businessName, { color: theme.text }]} numberOfLines={1}>
              {vendor.businessName || vendor.userName}
            </Text>
            {vendor.isVerified && (
              <MaterialCommunityIcons name="check-decagram" size={16} color={Colors.secondary} />
            )}
          </View>
          <Text style={[searchStyles.serviceType, { color: theme.textSecondary }]} numberOfLines={1}>
            {vendor.services?.join(', ') || 'Professional'}
          </Text>
          <View style={searchStyles.ratingRow}>
            <View style={searchStyles.stars}>
              {[1, 2, 3, 4, 5].map(i => (
                <Feather
                  key={i}
                  name="star"
                  size={13}
                  color={i <= Math.floor(rating) ? '#F59E0B' : '#D1D5DB'}
                />
              ))}
            </View>
            <Text style={[searchStyles.ratingText, { color: theme.textSecondary }]}>
              {rating.toFixed(1)} ({reviewCount})
            </Text>
          </View>
        </View>
        <Pressable onPress={handleSave} hitSlop={8} style={searchStyles.saveBtn}>
          <Feather name="heart" size={20} color={saved ? '#EF4444' : theme.textTertiary} />
        </Pressable>
      </View>

      {vendor.confirmations.length > 0 && (
        <View style={searchStyles.confirmationsRow}>
          {vendor.confirmations.map(conf => (
            <View key={conf.communityId} style={[searchStyles.confirmBadge, { backgroundColor: Colors.success + '15' }]}>
              <Feather name="check-circle" size={12} color={Colors.success} />
              <Text style={[searchStyles.confirmText, { color: Colors.success }]}>
                {conf.count} {conf.communityName}
              </Text>
            </View>
          ))}
        </View>
      )}

      {vendor.communities.length > 0 && vendor.confirmations.length === 0 && (
        <View style={searchStyles.communitiesRow}>
          {vendor.communities.slice(0, 3).map(comm => (
            <View key={comm.id} style={[searchStyles.communityTag, { backgroundColor: comm.color + '15' }]}>
              <Text style={[searchStyles.communityTagText, { color: comm.color }]}>{comm.name}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={searchStyles.cardBottom}>
        <View style={searchStyles.metaInfo}>
          {showDistance && vendor.distance > 0 && (
            <View style={searchStyles.distanceRow}>
              <Feather name="map-pin" size={12} color={theme.textTertiary} />
              <Text style={[searchStyles.distanceText, { color: theme.textSecondary }]}>
                {vendor.distance < 1 ? `${Math.round(vendor.distance * 1000)}m` : `${vendor.distance.toFixed(1)} km`} away
              </Text>
            </View>
          )}
          {vendor.languages && vendor.languages.length > 0 && (
            <View style={searchStyles.languagesRow}>
              <Feather name="globe" size={11} color={Colors.primary} />
              {vendor.languages.slice(0, 2).map((lang, idx) => (
                <View key={lang} style={[searchStyles.langTag, { backgroundColor: Colors.primary + '12' }]}>
                  <Text style={[searchStyles.langTagText, { color: Colors.primary }]}>
                    {lang}{idx === 0 && vendor.dialects && vendor.dialects.length > 0 ? ` · ${vendor.dialects[0]}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <View style={searchStyles.actionBtns}>
          {currentUser && currentUser.userType === 'seeker' && (
            <Pressable style={[searchStyles.msgBtn, { borderColor: theme.border }]} onPress={handleMessage}>
              <Feather name="message-circle" size={14} color={Colors.primary} />
            </Pressable>
          )}
          {(vendor.whatsapp || vendor.phone) && (
            <Pressable style={searchStyles.contactBtn} onPress={handleContact}>
              <Feather name={vendor.whatsapp ? 'message-circle' : 'phone'} size={14} color="#FFF" />
              <Text style={searchStyles.contactBtnText}>Contact</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const searchStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
    marginRight: 12,
  },
  videoIndicator: {
    position: 'absolute',
    left: 42,
    top: 42,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  businessName: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 2,
  },
  serviceType: {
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
  saveBtn: {
    paddingLeft: 8,
  },
  confirmationsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  confirmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  confirmText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  communitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  communityTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  communityTagText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaInfo: {
    flex: 1,
    gap: 4,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  msgBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  distanceText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  languagesRow: {
    flexDirection: 'row',
    gap: 6,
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
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  contactBtnText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFF',
  },
});
